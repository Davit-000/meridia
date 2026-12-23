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

const meet = (a: Box, b: Box, touching: number) =>
  a.right - touching > b.left &&
  a.left + touching < b.right &&
  a.bottom - touching > b.top &&
  a.top + touching < b.bottom;

/** What is wrong with the names, in words. */
export const faultsOf = async (page: Page, touching = 0) => {
  const {map: edge, names, note} = await namesOn(page);
  return names.flatMap((name, index) => [
    ...(note && meet(name, note, touching)
      ? [`the note lies on ${name.name}`]
      : []),
    ...names
      .slice(index + 1)
      .filter((other) => meet(name, other, touching))
      .map((other) => `${name.name} lies on ${other.name}`),
    ...(name.left + touching < edge.left ||
    name.right - touching > edge.right ||
    name.top + touching < edge.top ||
    name.bottom - touching > edge.bottom
      ? [`${name.name} leaves the map`]
      : []),
  ]);
};
