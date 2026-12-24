import {useState} from 'react';

/**
 * For a button that reads something again after a failure. `trying` is about
 * this press only: the page also asks by itself, and says nothing of that.
 */
export const useRetry = (read: () => Promise<unknown>) => {
  const [trying, setTrying] = useState(false);

  return {
    trying,
    retry: () => {
      setTrying(true);
      void read().finally(() => setTrying(false));
    },
  };
};
