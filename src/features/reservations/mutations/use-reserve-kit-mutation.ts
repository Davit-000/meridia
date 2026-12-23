import type {QueryClient} from '@tanstack/react-query';
import type {KitItem} from '#/features/reservations/utils/kit';

import {useMutation, useQueryClient} from '@tanstack/react-query';

import {reservationsQuery} from '#/features/reservations/queries/use-reservations-suspense-query';
import {confirmWithPasskey} from '#/features/reservations/utils/confirm-with-passkey';
import {needsSecondPerson} from '#/features/reservations/utils/kit';
import {requestSecondPerson} from '#/features/second-approval/utils/request-second-person';
import {TOOL, ToolResults} from '#/features/shop-tools/schemas/tool-schemas';
import {callShop} from '#/features/shop-tools/utils/call-shop';

/** The reservation, or null when a second person has to decide first. */
const reserveKit = async (
  queryClient: QueryClient,
  items: ReadonlyArray<KitItem>,
) => {
  const token = await confirmWithPasskey(items, 'Page');
  // The server decides by the same rule, so a page that skips this is refused.
  if (needsSecondPerson(items)) {
    await requestSecondPerson(queryClient, 'Page', items, token);
    return null;
  }
  const result = await callShop(TOOL.reserveKit, {items}, token);
  return ToolResults.reserveKit.parse(result).reservation;
};

/**
 * Pages read their data again on their own: see `useShopRefresh`. Until they
 * have, the list gets the new one from here, so that the button knows it at once.
 */
export const useReserveKitMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (items: ReadonlyArray<KitItem>) =>
      reserveKit(queryClient, items),
    onSuccess: (reservation) => {
      if (!reservation) return;
      queryClient.setQueryData(reservationsQuery.queryKey, (known) =>
        known && !known.some(({id}) => id === reservation.id)
          ? [reservation, ...known]
          : known,
      );
    },
  });
};
