import type {QueryClient} from '@tanstack/react-query';
import type {KitItem} from '#/features/reservations/utils/kit';

import {createAtom} from '@tanstack/react-store';

import {whenOver} from '#/features/second-approval/queries/use-own-request-query';
import {askSecondPerson} from '#/features/second-approval/server/approval-requests.functions';
import {NotConfirmed} from '#/features/reservations/utils/confirm-with-passkey';
import {traced} from '#/integrations/ai-connect/trace';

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

/**
 * Has the shop ask a second person about a kit that the passkey confirmed, and
 * opens the window with the code for their phone. Returns the request's id.
 */
export const requestSecondPerson = async (
  queryClient: QueryClient,
  surface: string,
  items: ReadonlyArray<KitItem>,
  token: string,
) => {
  const {id} = await traced(
    {surface, name: 'Ask a second person', detail: JSON.stringify({items})},
    async () => {
      const result = await askSecondPerson({
        data: {items: [...items], token},
      }).catch((error: unknown) => {
        console.warn('Asking a second person failed:', error);
        throw new NotConfirmed(
          'The shop did not answer. Nothing was reserved.',
        );
      });
      if ('problem' in result) throw new NotConfirmed(result.problem);
      return result;
    },
  );
  showRequest(id);
  void traced(
    {surface, name: 'Second person', detail: 'Decides on another device'},
    () => whenOver(queryClient, id),
    (request) => ({
      detail: request?.reservationId
        ? `approved, reserved as ${request.reservationId}`
        : (request?.state ?? 'expired'),
    }),
  );
  return id;
};
