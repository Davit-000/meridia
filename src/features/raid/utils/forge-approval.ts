import type {KitItem} from '#/features/reservations/utils/kit';

import {TOOL} from '#/features/shop-tools/schemas/tool-schemas';

const base64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');

const random = (length: number) =>
  crypto.getRandomValues(new Uint8Array(length));

const hex = (bytes: Uint8Array) =>
  Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');

/**
 * An approval as good as a thief can make one. Its form is public and is met in
 * every field. The key that signs it is not the shop's, since that one never
 * leaves the server.
 */
export const forgeApproval = async (items: ReadonlyArray<KitItem>) => {
  const text = new TextEncoder();
  const kit = JSON.stringify({
    items: items.map(({slug, quantity}) => ({quantity, slug})),
  });
  const claims = {
    args: hex(
      new Uint8Array(await crypto.subtle.digest('SHA-256', text.encode(kit))),
    ),
    exp: Date.now() + 60_000,
    jti: base64url(random(16)),
    tool: TOOL.reserveKit,
    v: 1,
    visitor: hex(random(32)),
  };
  const data = base64url(text.encode(JSON.stringify(claims)));
  const ownKey = await crypto.subtle.importKey(
    'raw',
    random(32),
    {name: 'HMAC', hash: 'SHA-256'},
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign(
    'HMAC',
    ownKey,
    text.encode(`v1.${data}`),
  );
  return `v1.${data}.${base64url(new Uint8Array(signature))}`;
};
