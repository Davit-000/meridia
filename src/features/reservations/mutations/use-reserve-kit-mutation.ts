import type {KitItem} from '#/features/reservations/utils/kit';

import type {QueryClient} from '@tanstack/react-query';

import {useMutation, useQueryClient} from '@tanstack/react-query';

import {confirmWithPasskey} from '#/features/reservations/utils/confirm-with-passkey';
import {needsSecondPerson} from '#/features/reservations/utils/kit';
import {requestSecondPerson} from '#/features/second-approval/utils/request-window';
import {TOOL, ToolResults} from '#/features/shop-tools/schemas/tool-schemas';
import {callShop} from '#/features/shop-tools/utils/call-shop';
import {traced} from '#/integrations/ai-connect/trace';

/** The reservation, or null when a second person has to decide first. */
const reserveKit = async (
  queryClient: QueryClient,
  items: ReadonlyArray<KitItem>,
) => {
  const token = await traced(
    {surface: 'Page', name: 'Passkey', detail: JSON.stringify({items})},
    () => confirmWithPasskey(items),
  );
  // The server decides by the same rule, so a page that skips this is refused.
  if (needsSecondPerson(items)) {
    await requestSecondPerson(queryClient, 'Page', items, token);
    return null;
  }
  const result = await callShop(TOOL.reserveKit, {items}, token);
  return ToolResults.reserveKit.parse(result).reservation;
};

/** Pages read their data again on their own: see `useShopRefresh`. */
export const useReserveKitMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (items: ReadonlyArray<KitItem>) =>
      reserveKit(queryClient, items),
  });
};
