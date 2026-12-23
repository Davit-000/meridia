import type {QueryClient} from '@tanstack/react-query';
import type {KitItem} from '#/features/reservations/utils/kit';

import {whenOver} from '#/features/second-approval/queries/use-own-request-query';
import {askSecondPerson} from '#/features/second-approval/server/approval-requests.functions';
import {showRequest} from '#/features/second-approval/utils/request-window';
import {traced} from '#/integrations/ai-connect/trace';
import {Refusal} from '#/utils/refusal';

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
        throw new Refusal('The shop did not answer. Nothing was reserved.');
      });
      if ('problem' in result) throw new Refusal(result.problem);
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
