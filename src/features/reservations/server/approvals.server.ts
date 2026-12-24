import {randomUUID} from 'node:crypto';
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from '@simplewebauthn/server';
import {
  ApprovalTokenError,
  issueApprovalToken,
  verifyApprovalToken,
} from '@tensorpass/aiconnect/approval-token';
import {and, eq, lte} from 'drizzle-orm';

import type {
  AuthenticationResponseJSON,
  AuthenticatorTransport,
  RegistrationResponseJSON,
} from '@simplewebauthn/server';
import type {ApprovalTokenStore} from '@tensorpass/aiconnect/approval-token';
import type {Transaction} from '#/db/client.server';
import type {PasskeyResponse} from '#/features/reservations/schemas/passkey-response-schema';
import {db} from '#/db/client.server';
import {approvalChallenge, passkey, spentToken} from '#/db/schema/approvals';
import {env} from '#/env.server';
import {lockVisitor} from '#/features/reservations/server/reservations.server';
import {Refusal} from '#/utils/refusal';

const CHALLENGE_MS = 5 * 60 * 1000;
const TOKEN_MS = 2 * 60 * 1000;
/** A visitor is one browser, so more than one means that some were lost. */
const MAX_PASSKEYS = 5;
/** Bytes. The largest key that the shop accepts is far smaller. */
const MAX_PUBLIC_KEY = 2048;

type ApprovedCall = Readonly<{
  toolName: string;
  arguments: Record<string, unknown>;
}>;

const passkeysOf = (visitorId: string) =>
  db.select().from(passkey).where(eq(passkey.visitorId, visitorId));

const describePasskey = ({id, transports}: typeof passkey.$inferSelect) => ({
  id,
  transports: transports as Array<AuthenticatorTransport>,
});

/**
 * Asks the visitor's passkey about one call. A visitor without a passkey, or who
 * lost theirs, makes one, and making it confirms the call as well.
 *
 * An approval means that a passkey of this visitor signed exactly this call, and
 * that no text an AI has read can do that. It does not prove a person: software
 * can answer like a device, and whoever has the cookie can make a new passkey.
 */
export const beginApproval = async (
  visitorId: string,
  call: ApprovedCall,
  origin: string,
  newPasskey = false,
) => {
  const rpID = new URL(origin).hostname;
  const passkeys = await passkeysOf(visitorId);
  const question =
    passkeys.length && !newPasskey
      ? {
          kind: 'authenticate' as const,
          options: await generateAuthenticationOptions({
            rpID,
            userVerification: 'required',
            allowCredentials: passkeys.map(describePasskey),
          }),
        }
      : {
          kind: 'register' as const,
          options: await generateRegistrationOptions({
            rpID,
            rpName: 'Meridian Instruments',
            userName: 'Meridian reservations',
            // A device that still has the passkey refuses to make a second one.
            excludeCredentials: passkeys.map(describePasskey),
            authenticatorSelection: {
              userVerification: 'required',
              residentKey: 'discouraged',
            },
          }),
        };

  const approvalId = randomUUID();
  await db
    .delete(approvalChallenge)
    .where(lte(approvalChallenge.expiresAt, new Date()));
  await db.insert(approvalChallenge).values({
    ...call,
    id: approvalId,
    visitorId,
    kind: question.kind,
    challenge: question.options.challenge,
    expiresAt: new Date(Date.now() + CHALLENGE_MS),
  });
  // No extension is used, and their types hold values JSON cannot carry.
  return question.kind === 'register'
    ? {
        approvalId,
        kind: question.kind,
        options: {...question.options, extensions: undefined},
      }
    : {
        approvalId,
        kind: question.kind,
        options: {...question.options, extensions: undefined},
      };
};

const isRegistration = (
  answer: PasskeyResponse,
): answer is RegistrationResponseJSON => 'attestationObject' in answer.response;

type Expected = Readonly<{
  expectedChallenge: string;
  expectedOrigin: string;
  expectedRPID: string;
  requireUserVerification: true;
}>;

/** The library throws on a mismatch, with words for a developer. */
const notVerified = (error: unknown) => {
  console.warn('Passkey check failed:', error);
  return {
    verified: false as const,
    registrationInfo: undefined,
    authenticationInfo: undefined,
  };
};

const register = async (
  visitorId: string,
  response: RegistrationResponseJSON,
  expected: Expected,
) => {
  const {verified, registrationInfo} = await verifyRegistrationResponse({
    response,
    ...expected,
  }).catch(notVerified);
  if (!verified) return false;

  const {id, publicKey, counter} = registrationInfo.credential;
  if (publicKey.length > MAX_PUBLIC_KEY) return false;

  return db.transaction(async (tx) => {
    await lockVisitor(tx, visitorId);
    const own = eq(passkey.visitorId, visitorId);
    // Someone who makes this many has lost the others. The new one has to work,
    // so it takes their place.
    if ((await tx.$count(passkey, own)) >= MAX_PASSKEYS) {
      await tx.delete(passkey).where(own);
    }
    const made = await tx
      .insert(passkey)
      .values({
        id,
        visitorId,
        publicKey: Buffer.from(publicKey).toString('base64url'),
        counter,
        transports: response.response.transports ?? [],
      })
      .onConflictDoNothing()
      .returning();
    return made.length === 1;
  });
};

const authenticate = async (
  visitorId: string,
  response: AuthenticationResponseJSON,
  expected: Expected,
) => {
  const known = (await passkeysOf(visitorId)).find(
    ({id}) => id === response.id,
  );
  if (!known) return false;

  const {verified, authenticationInfo} = await verifyAuthenticationResponse({
    response,
    ...expected,
    credential: {
      ...describePasskey(known),
      publicKey: new Uint8Array(Buffer.from(known.publicKey, 'base64url')),
      counter: known.counter,
    },
  }).catch(notVerified);
  if (!verified) return false;

  await db
    .update(passkey)
    .set({counter: authenticationInfo.newCounter})
    .where(eq(passkey.id, known.id));
  return true;
};

/** Checks the passkey's answer and signs a one-time token for that one call. */
export const finishApproval = async (
  visitorId: string,
  approvalId: string,
  response: PasskeyResponse,
  origin: string,
) => {
  // Taken before anything is checked, so each question is answered once.
  const [asked] = await db
    .delete(approvalChallenge)
    .where(
      and(
        eq(approvalChallenge.id, approvalId),
        eq(approvalChallenge.visitorId, visitorId),
      ),
    )
    .returning();
  if (!asked || asked.expiresAt <= new Date()) {
    throw new Refusal('This check has expired. Ask for the reservation again.');
  }

  const expected: Expected = {
    expectedChallenge: asked.challenge,
    expectedOrigin: origin,
    expectedRPID: new URL(origin).hostname,
    requireUserVerification: true,
  };
  const made = isRegistration(response);
  const verified =
    made === (asked.kind === 'register') &&
    (made
      ? await register(visitorId, response, expected)
      : await authenticate(visitorId, response, expected));
  if (!verified) throw new Refusal('The passkey could not be verified.');

  return issueApprovalToken(
    {
      toolName: asked.toolName,
      arguments: asked.arguments,
      visitorId,
      expiresAt: Date.now() + TOKEN_MS,
    },
    env.APPROVAL_TOKEN_KEY,
  );
};

/** Finds nothing wrong with a token that it sees twice. Only for a first look. */
const NO_LEDGER: ApprovalTokenStore = {consume: () => Promise.resolve(true)};

/** Remembers used tokens in the database, so a restart does not revive them. */
const ledgerIn = (tx: Transaction): ApprovalTokenStore => ({
  consume: async (id, expiresAt) => {
    const taken = await tx
      .insert(spentToken)
      .values({id, expiresAt: new Date(expiresAt)})
      .onConflictDoNothing()
      .returning();
    return taken.length === 1;
  },
});

/** Spends an approval in the transaction of the write that it allows. */
export type SpendApproval = (tx: Transaction) => Promise<void>;

/**
 * Checks that a token is for exactly this call, and returns what spends it. The
 * write has to run that in its own transaction: a kit that is refused after it
 * gives the approval back, and of two calls with one token only one goes on.
 */
export const requireApproval = async (
  visitorId: string,
  token: unknown,
  call: ApprovedCall,
): Promise<SpendApproval> => {
  if (typeof token !== 'string') {
    throw new Refusal(
      'The visitor has to confirm this with a passkey on the Meridian site.',
    );
  }
  const verify = async (store: ApprovalTokenStore) => {
    try {
      await verifyApprovalToken(
        token,
        {...call, visitorId},
        {key: env.APPROVAL_TOKEN_KEY, store},
      );
    } catch (error) {
      if (!(error instanceof ApprovalTokenError)) throw error;
      throw new Refusal(
        `The approval was refused (${error.reason}). Nothing was reserved.`,
      );
    }
  };

  await verify(NO_LEDGER);
  await db.delete(spentToken).where(lte(spentToken.expiresAt, new Date()));
  return (tx) => verify(ledgerIn(tx));
};
