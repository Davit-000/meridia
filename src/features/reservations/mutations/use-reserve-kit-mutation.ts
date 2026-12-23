import type {KitItem} from '#/features/reservations/utils/kit';

import {useMutation} from '@tanstack/react-query';

import {confirmWithPasskey} from '#/features/reservations/utils/confirm-with-passkey';
import {TOOL, ToolResults} from '#/features/shop-tools/schemas/tool-schemas';
import {callShop} from '#/features/shop-tools/utils/call-shop';
import {traced} from '#/integrations/ai-connect/trace';

const reserveKit = async (items: ReadonlyArray<KitItem>) => {
  const token = await traced(
    {surface: 'Page', name: 'Passkey', detail: JSON.stringify({items})},
    () => confirmWithPasskey(items),
  );
  const result = await callShop(TOOL.reserveKit, {items}, token);
  return ToolResults.reserveKit.parse(result).reservation;
};

/** Pages read their data again on their own: see `useShopRefresh`. */
export const useReserveKitMutation = () =>
  useMutation({mutationFn: reserveKit});
