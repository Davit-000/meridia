import {LOCAL_CONNECT_SOURCES} from '@tensorpass/aiconnect/local-connection';

/**
 * Where AI Connect connects from the page: a sign-in to OpenRouter or
 * TensorPass and, on Android, the TensorPass app on the phone itself.
 */
const AI_CONNECT = [
  'https://openrouter.ai',
  'https://plan.tensorpass.app',
  ...LOCAL_CONNECT_SOURCES,
].join(' ');

export const securityHeaders = (nonce: string) => ({
  'Content-Security-Policy': [
    `default-src 'self'`,
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`,
    // React and AI Connect set style attributes, which a nonce cannot cover.
    `style-src 'self' 'unsafe-inline'`,
    `img-src 'self' data: blob:`,
    `connect-src 'self' ${AI_CONNECT}`,
    `worker-src 'self' blob:`,
    `object-src 'none'`,
    `base-uri 'none'`,
    `form-action 'self'`,
    `frame-ancestors 'none'`,
  ].join('; '),
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  // The microphone is for dictating a question.
  'Permissions-Policy': 'camera=(), geolocation=(), microphone=(self)',
});
