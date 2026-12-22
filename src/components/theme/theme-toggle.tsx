import type {FC} from 'react';

import {useSyncExternalStore} from 'react';
import {MoonIcon, SunIcon} from 'lucide-react';

import {Button} from '#/components/ui/button';

const STORAGE_KEY = 'theme';

/** Runs before the first paint, so the page never flashes the wrong theme. */
export const themeScript = `(function(){var t=null;try{t=localStorage.getItem('${STORAGE_KEY}')}catch(e){}var d=t?t==='dark':matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.classList.toggle('dark',d);document.documentElement.style.colorScheme=d?'dark':'light'})();`;

const subscribe = (onChange: () => void) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {attributeFilter: ['class']});
  return () => observer.disconnect();
};
const isDark = () => document.documentElement.classList.contains('dark');

/** Whether the site is showing its dark theme now. */
export const useIsDark = () =>
  useSyncExternalStore(subscribe, isDark, () => false);

export const ThemeToggle: FC = () => {
  const dark = useIsDark();

  const toggle = () => {
    const root = document.documentElement;
    const next = dark ? 'light' : 'dark';
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Storage can be blocked. The choice then lasts for this visit.
    }
    root.classList.toggle('dark', !dark);
    root.style.colorScheme = next;
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggle}
      aria-label={dark ? 'Use the light theme' : 'Use the dark theme'}
    >
      {dark ? <SunIcon /> : <MoonIcon />}
    </Button>
  );
};
