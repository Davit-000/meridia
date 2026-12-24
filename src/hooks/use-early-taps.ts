import {useEffect} from 'react';

type Tap = Readonly<{
  part: HTMLElement;
  words: string;
  /** Whether what it opens was open, or null for a part that opens nothing. */
  expanded: string | null;
}>;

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
 *
 * Whoever got no answer taps again. When that comes just after the page has done
 * the first one, it would undo it, such as close what has opened. So a part that
 * was done takes no other tap for a moment.
 */
export const earlyTapsScript = `(function(){
var taps=new Map(),done=null,until=0;
function hold(event){
var part=event.isTrusted&&event.target.closest('[data-early-tap]');
if(!part)return;
if(done){if(done.has(part)&&event.timeStamp<until)event.stopPropagation();return}
event.stopPropagation();
var kind=part.dataset.earlyTap,last=taps.get(kind);
if(last)last.part.removeAttribute('data-tapped');
taps.delete(kind);
taps.set(kind,{part:part,words:part.innerText,expanded:part.getAttribute('aria-expanded')});
part.setAttribute('data-tapped','');
}
window.addEventListener('click',hold,true);
window.earlyTaps={take:function(){
var held=Array.from(taps.values());
done=new Set(held.map(function(tap){return tap.part}));
until=performance.now()+1000;
setTimeout(function(){window.removeEventListener('click',hold,true)},3000);
delete window.earlyTaps;
return held;
}};
})();`;

/**
 * Does what was tapped before the page was ready, unless it is gone by now. What
 * the page has opened by itself in the meantime, a tap to open it does not close.
 */
export const useEarlyTaps = () => {
  useEffect(() => {
    // Later than the effects that bring back what the tab kept.
    const timer = setTimeout(() => {
      for (const {part, words, expanded} of window.earlyTaps?.take() ?? []) {
        part.removeAttribute('data-tapped');
        if (
          part.isConnected &&
          part.innerText === words &&
          part.getAttribute('aria-expanded') === expanded
        ) {
          part.click();
        }
      }
    });
    return () => clearTimeout(timer);
  }, []);
};
