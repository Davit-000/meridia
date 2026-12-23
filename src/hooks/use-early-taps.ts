import {useEffect} from 'react';

type Tap = Readonly<{part: HTMLElement; words: string}>;

declare global {
  interface Window {
    /** Taps that wait for the page, the last one of each kind. */
    earlyTaps?: Readonly<{take: () => ReadonlyArray<Tap>}>;
  }
}

/**
 * Runs while the page is still being read. On a slow phone, a button is seen
 * some seconds before it works, and a tap in between would be lost. This keeps
 * the last tap on parts with `data-early-tap`, one for each of its values, and
 * nothing else gets to hear of it, so that it cannot count twice.
 */
export const earlyTapsScript = `(function(){var taps=new Map();function hold(event){var part=event.target.closest('[data-early-tap]');if(!part)return;event.stopPropagation();var kind=part.dataset.earlyTap,last=taps.get(kind);if(last)last.part.removeAttribute('data-tapped');taps.delete(kind);taps.set(kind,{part:part,words:part.innerText});part.setAttribute('data-tapped','')}window.addEventListener('click',hold,true);window.earlyTaps={take:function(){window.removeEventListener('click',hold,true);delete window.earlyTaps;return Array.from(taps.values())}}})();`;

/** Does what was tapped before the page was ready, unless it is gone by now. */
export const useEarlyTaps = () => {
  useEffect(() => {
    // Later than the effects that bring back what the tab kept.
    const timer = setTimeout(() => {
      for (const {part, words} of window.earlyTaps?.take() ?? []) {
        part.removeAttribute('data-tapped');
        if (part.isConnected && part.innerText === words) part.click();
      }
    });
    return () => clearTimeout(timer);
  }, []);
};
