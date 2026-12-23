import {takeAlong} from '#/integrations/ai-connect/waiting-task';

const KEY = 'meridian:scripted-wallet';

/** Whether fixed rules answer in this tab, in place of an AI account. */
export const isScripted = () => {
  try {
    return (
      typeof window !== 'undefined' && sessionStorage.getItem(KEY) === 'on'
    );
  } catch {
    return false;
  }
};

/** The client is built once per page load, so a change loads the page again. */
export const setScripted = (on: boolean) => {
  if (on) {
    sessionStorage.setItem(KEY, 'on');
    // What the visitor asked for before goes on with the script.
    takeAlong();
  }
  if (!on) sessionStorage.removeItem(KEY);
  window.location.reload();
};

/** Puts the scripted wallet in the page. AI Connect finds it as it would any. */
export const announceScripted = () => {
  void import('#/features/scripted-demo/utils/scripted-wallet').then(
    ({announceScriptedWallet}) => announceScriptedWallet(),
  );
};
