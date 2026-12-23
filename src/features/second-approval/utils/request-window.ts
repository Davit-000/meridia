import type {KitItem} from '#/features/reservations/utils/kit';

import {createAtom} from '@tanstack/react-store';

type Harbour = Readonly<{
  shown: boolean;
  /** The request that this browser waits for, or last waited for. */
  id?: string;
  /** Both sides played on one screen, with a kit that nobody reserves. */
  rehearsal?: ReadonlyArray<KitItem>;
}>;

/** The window with the two lights. There is one, whoever asked for the kit. */
export const harbourAtom = createAtom<Harbour>({shown: false});

const KEPT = 'meridian:approval-request';

const keep = (id: string | undefined) => {
  try {
    if (id) localStorage.setItem(KEPT, id);
    else localStorage.removeItem(KEPT);
  } catch {
    // Storage can be blocked. The request then lasts for this page.
  }
};

export const showRequest = (id: string) => {
  keep(id);
  harbourAtom.set({shown: true, id});
};

export const rehearse = (items: ReadonlyArray<KitItem>) =>
  harbourAtom.set(({id}) => ({shown: true, id, rehearsal: items}));

export const endRehearsal = () =>
  harbourAtom.set(({id}) => ({shown: Boolean(id), id}));

export const hideHarbour = () =>
  harbourAtom.set(({id}) => ({shown: false, id}));

/** Once it is over and seen, the next visit does not start with it. */
export const forgetRequest = () => {
  keep(undefined);
  harbourAtom.set({shown: false});
};

/** Takes up a request again after the tab or the browser was closed. */
export const recallRequest = () => {
  if (harbourAtom.get().id) return;
  try {
    const id = localStorage.getItem(KEPT);
    if (id) harbourAtom.set({shown: false, id});
  } catch {
    // Nothing was kept.
  }
};

/** The link for the second person. The part after # is sent to no server. */
export const linkOf = (secret: string) =>
  `${window.location.origin}/approve#${secret}`;
