import type {
  AuthenticationResponseJSON,
  RegistrationResponseJSON,
} from '@simplewebauthn/server';

import {z} from 'zod';

/** How a browser can reach a passkey. Only these are kept. */
export const TRANSPORTS = ['ble', 'hybrid', 'internal', 'nfc', 'usb'] as const;

/** Binary data as a passkey sends it. Real answers stay far below each limit. */
const base64url = (max: number) =>
  z
    .string()
    .min(1)
    .max(max)
    .regex(/^[\w-]+$/);

/** 1,023 bytes, the longest id that WebAuthn allows. */
const CredentialIdSchema = base64url(1364);

const knownTransports = (names: ReadonlyArray<string>) =>
  TRANSPORTS.filter((name) => names.includes(name));

const common = {
  id: CredentialIdSchema,
  rawId: CredentialIdSchema,
  type: z.literal('public-key'),
};

/** We ask for no extension, so what a browser adds of them is not read. */
const withoutExtensions = <T extends object>(answer: T) => ({
  ...answer,
  clientExtensionResults: {},
});

const RegistrationSchema = z
  .object({
    ...common,
    response: z.object({
      clientDataJSON: base64url(4096),
      attestationObject: base64url(16_384),
      transports: z
        .array(z.string().max(32))
        .max(16)
        .default([])
        .transform(knownTransports),
    }),
  })
  .transform((answer): RegistrationResponseJSON => withoutExtensions(answer));

const AuthenticationSchema = z
  .object({
    ...common,
    response: z.object({
      clientDataJSON: base64url(4096),
      authenticatorData: base64url(4096),
      signature: base64url(8192),
      // Some devices send an empty one.
      userHandle: z.string().max(128).optional(),
    }),
  })
  .transform((answer): AuthenticationResponseJSON => withoutExtensions(answer));

/**
 * What a passkey answers, new or known. Fields that the shop does not use are
 * left out, and what is left has a limit, since a part of it is stored.
 */
export const PasskeyResponseSchema = z.union([
  RegistrationSchema,
  AuthenticationSchema,
]);

export type PasskeyResponse = z.output<typeof PasskeyResponseSchema>;
