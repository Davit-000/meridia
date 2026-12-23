import {
  createHash,
  generateKeyPairSync,
  randomBytes,
  sign
  
} from 'node:crypto';
import type {KeyObject} from 'node:crypto';
import {isoCBOR} from '@simplewebauthn/server/helpers';

const ORIGIN = 'http://localhost:5173';

const base64url = (bytes: Uint8Array) =>
  Buffer.from(bytes).toString('base64url');
const sha256 = (data: Uint8Array | string) =>
  createHash('sha256').update(data).digest();

/** Answers the shop's questions as the device of a visitor would. */
export const newDevice = (id = randomBytes(16)) => {
  const {publicKey, privateKey} = generateKeyPairSync('ec', {
    namedCurve: 'P-256',
  });
  const {x, y} = publicKey.export({format: 'jwk'}) as {x: string; y: string};
  let counter = 0;

  const clientData = (type: string, challenge: string) =>
    Buffer.from(
      JSON.stringify({type, challenge, origin: ORIGIN, crossOrigin: false}),
    );
  /** The flags say that the owner is present and was recognised. */
  const authData = (flags: number, ...rest: Array<Uint8Array>) => {
    const count = Buffer.alloc(4);
    count.writeUInt32BE((counter += 1));
    return Buffer.concat([
      sha256('localhost'),
      Buffer.from([flags]),
      count,
      ...rest,
    ]);
  };

  return {
    id: base64url(id),
    register: (challenge: string) => {
      const key = isoCBOR.encode(
        new Map<number, number | Uint8Array>([
          [1, 2],
          [3, -7],
          [-1, 1],
          [-2, new Uint8Array(Buffer.from(x, 'base64url'))],
          [-3, new Uint8Array(Buffer.from(y, 'base64url'))],
        ]),
      );
      const size = Buffer.alloc(2);
      size.writeUInt16BE(id.length);
      const attestation = isoCBOR.encode(
        new Map<string, unknown>([
          ['fmt', 'none'],
          ['attStmt', new Map()],
          [
            'authData',
            new Uint8Array(authData(0x45, Buffer.alloc(16), size, id, key)),
          ],
        ]) as never,
      );
      return {
        id: base64url(id),
        rawId: base64url(id),
        type: 'public-key' as const,
        clientExtensionResults: {},
        response: {
          clientDataJSON: base64url(clientData('webauthn.create', challenge)),
          attestationObject: base64url(attestation),
          transports: ['internal'],
        },
      };
    },
    authenticate: (challenge: string, key: KeyObject = privateKey) => {
      const client = clientData('webauthn.get', challenge);
      const data = authData(0x05);
      return {
        id: base64url(id),
        rawId: base64url(id),
        type: 'public-key' as const,
        clientExtensionResults: {},
        response: {
          clientDataJSON: base64url(client),
          authenticatorData: base64url(data),
          signature: base64url(
            sign('sha256', Buffer.concat([data, sha256(client)]), key),
          ),
        },
      };
    },
  };
};
