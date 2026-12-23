import {guards} from '#/features/shop-tools/utils/guards';

const KEY = 'ask=';

/**
 * What a link has behind its # to open the assistant with this question. The
 * visitor sends it, since anyone can write such a link. No server gets it.
 */
export const askHash = (question: string) => KEY + encodeURIComponent(question);

/** The question that a link brought along, by what stands behind its #. */
export const questionIn = (hash: string) => {
  if (!hash.startsWith(KEY)) return undefined;
  const given = hash.slice(KEY.length);
  try {
    // The router may have read the address already, and a lone % is no code then.
    const question = decodeURIComponent(given).trim();
    return question && question.length <= guards.maxInputLength!
      ? question
      : undefined;
  } catch {
    return undefined;
  }
};
