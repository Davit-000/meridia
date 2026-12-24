/**
 * The part of the page around `element` that takes the focus once the element
 * is gone. A part says that it does with `tabIndex={-1}`, and the whole page's
 * content is the last one.
 */
export const focusHeirOf = (element: Element | null) =>
  element?.parentElement?.closest<HTMLElement>('[tabindex="-1"]') ?? null;

/**
 * As the `ref` of what can go away while it has the focus, such as a button
 * that has done its work. Whoever uses the keyboard goes on from there, and not
 * from the top of the page.
 */
export const passFocusOn = (part: HTMLElement | null) => () => {
  if (!part?.contains(document.activeElement)) return;
  focusHeirOf(part)?.focus({preventScroll: true});
};
