type Waiting = Readonly<{text: string; attachments: ReadonlyArray<unknown>}>;

type Kept = Readonly<{
  text: string;
  /** Its files are gone with the page, so the visitor has to look at it first. */
  hadFiles: boolean;
}>;

const KEY = 'meridian:waiting-question';

/**
 * Keeps a question that waits for an AI over a new load of the page, in this tab
 * only. The scripted stand-in and some sign-ins load the page again.
 */
export const keepQuestion = (question: Waiting | undefined) => {
  try {
    if (question?.text) {
      const kept: Kept = {
        text: question.text,
        hadFiles: question.attachments.length > 0,
      };
      sessionStorage.setItem(KEY, JSON.stringify(kept));
    } else {
      sessionStorage.removeItem(KEY);
    }
  } catch {
    // Without storage, it lasts as long as the page.
  }
};

export const keptQuestion = (): Kept | undefined => {
  try {
    const kept = sessionStorage.getItem(KEY);
    return kept ? (JSON.parse(kept) as Kept) : undefined;
  } catch {
    return undefined;
  }
};

/** AI Connect's own keys for a conversation and for a question sent along. */
const CONVERSATION = 'aiconnect:chat:';
const SENT_ALONG = '#aiconnect-draft=';

/**
 * Whether the assistant has something to do on a page that nobody opened it on:
 * a conversation to take back, with a second person who may still decide, or a
 * question from another browser.
 */
export const hasUnfinished = () => {
  try {
    return (
      window.location.hash.startsWith(SENT_ALONG) ||
      Object.keys(sessionStorage).some((key) => key.startsWith(CONVERSATION))
    );
  } catch {
    return false;
  }
};
