import {createHash, randomBytes} from 'node:crypto';
import {
  getCookie,
  getRequestHeader,
  getRequestIP,
  setCookie,
  setResponseHeader,
} from '@tanstack/react-start/server';

import {env} from '#/env.server';
import {networkOf} from '#/features/visitor/utils/network-of';
import {CallerLimiter} from '#/features/visitor/utils/rate-limiter';

const COOKIE = 'meridian_visitor';
const TOKEN = /^[0-9a-f]{64}$/;
const YEAR_SECONDS = 365 * 24 * 60 * 60;

/** The address visitors use. */
export const siteOrigin = (request: Request) =>
  env.PUBLIC_ORIGIN ?? new URL(request.url).origin;

/**
 * Who is asking, or null without the cookie. A visitor is a random token with no
 * account behind it. Only its hash is stored, so the data gives no cookies away.
 */
export const visitorIdOf = () => {
  const token = getCookie(COOKIE);
  return token && TOKEN.test(token)
    ? createHash('sha256').update(token).digest('hex')
    : null;
};

/** A shared cache would hand one visitor's cookie and reservations to the next. */
export const keepFromCaches = () =>
  setResponseHeader('Cache-Control', 'no-store');

export const welcomeVisitor = (request: Request) => {
  if (visitorIdOf()) return;
  setCookie(COOKIE, randomBytes(32).toString('hex'), {
    httpOnly: true,
    // Strict would hide it from a visit through a link on another site, which
    // would then look new. Writes from other sites are refused by their origin.
    sameSite: 'lax',
    secure: siteOrigin(request).startsWith('https:'),
    path: '/',
    maxAge: YEAR_SECONDS,
  });
};

const callerAddress = () =>
  env.ADDRESS_HEADER ? getRequestHeader(env.ADDRESS_HEADER) : getRequestIP();

const limit = (perVisitor: number) => {
  const limiter = new CallerLimiter(perVisitor);
  return () =>
    limiter.take({
      visitor: visitorIdOf(),
      address: networkOf(callerAddress() ?? ''),
    });
};

/** Seconds to wait before the next request, or 0 when this one may go on. */
export const secondsToWait = limit(env.RATE_LIMIT_PER_MINUTE);

/**
 * The same for reading how a request for approval stands. A laptop asks each
 * second or two, so this has a count of its own and takes nothing from the one
 * that writes need.
 */
export const secondsToWatch = limit(120);

/** The same for what pages read of the stock and of a visitor's reservations. */
export const secondsToRead = limit(120);

/** For a page, a program and the visitor's browser alike. */
export const tooManyRequests = (seconds: number) =>
  new Response('Too many requests', {
    status: 429,
    headers: {'Retry-After': String(seconds)},
  });
