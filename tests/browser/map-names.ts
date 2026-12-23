import type {Page} from '@playwright/test';

import {map} from './site';

type Box = Readonly<{
  name: string;
  left: number;
  right: number;
  top: number;
  bottom: number;
}>;

/** Where the names of the stops are, without those that had no room. */
export const namesOn = (page: Page) =>
  map(page).evaluate((element) => {
    const boxOf = (name: string, part: Element): Box => {
      const {left, right, top, bottom} = part.getBoundingClientRect();
      return {name, left, right, top, bottom};
    };
    const edge = boxOf('the map', element);
    const padding = getComputedStyle(element);
    return {
      // Words lie over its padding, or it fades there.
      map: {
        ...edge,
        left: edge.left + parseFloat(padding.paddingLeft),
        bottom: edge.bottom - parseFloat(padding.paddingBottom),
      },
      note: [...element.querySelectorAll('[data-part="note"]')]
        .map((part) => boxOf('the note', part))
        .find(({left, right}) => right > left),
      names: [...element.querySelectorAll<SVGElement>('[data-part="name"]')]
        .filter(({style}) => style.opacity !== '0')
        .map((name) => boxOf(name.textContent, name)),
    };
  });

const meet = (a: Box, b: Box) =>
  a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom;

/** What is wrong with the names, in words. */
export const faultsOf = async (page: Page) => {
  const {map: edge, names, note} = await namesOn(page);
  return names.flatMap((name, index) => [
    ...(note && meet(name, note) ? [`the note lies on ${name.name}`] : []),
    ...names
      .slice(index + 1)
      .filter((other) => meet(name, other))
      .map((other) => `${name.name} lies on ${other.name}`),
    ...(name.left < edge.left ||
    name.right > edge.right ||
    name.top < edge.top ||
    name.bottom > edge.bottom
      ? [`${name.name} leaves the map`]
      : []),
  ]);
};
