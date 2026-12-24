import type {QueryClient} from '@tanstack/react-query';
import type {KitItem} from '#/features/reservations/utils/kit';

import {
  notifyManager,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';

import {stockQuery} from '#/features/catalog/queries/use-stock-query';
import {stockWithout} from '#/features/catalog/utils/search-catalog';
import {reservationsQuery} from '#/features/reservations/queries/use-reservations-query';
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
 * Claims nothing before the server has answered, since a passkey and the server
 * decide. Then the list and the stock change together, from its answer, or the
 * page would offer a unit that is no longer there. It reads both again after
 * that: see `useShopRefresh`.
 */
export const useReserveKitMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (items: ReadonlyArray<KitItem>) =>
      reserveKit(queryClient, items),
    onSuccess: (reservation) => {
      if (!reservation) return;
      notifyManager.batch(() => {
        queryClient.setQueryData(reservationsQuery.queryKey, (known) =>
          known && !known.some(({id}) => id === reservation.id)
            ? [reservation, ...known]
            : known,
        );
        queryClient.setQueryData(
          stockQuery.queryKey,
          (known) => known && stockWithout(known, reservation.items),
        );
      });
    },
  });
};
