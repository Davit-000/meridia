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
  if (on) sessionStorage.setItem(KEY, 'on');
  else sessionStorage.removeItem(KEY);
  window.location.reload();
};
