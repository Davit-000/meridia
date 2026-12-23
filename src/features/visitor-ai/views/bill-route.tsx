import type {FC} from 'react';

import {
  ArrowLeftRightIcon,
  KeyRoundIcon,
  PanelTopIcon,
  ShieldCheckIcon,
  WrenchIcon,
} from 'lucide-react';

import {Text} from '#/components/common/text';

/** What the AI's answers end at: its game is checked, and its plan uses tools. */
const SHOP = {
  game: {icon: ShieldCheckIcon, name: 'The shop’s check'},
  plan: {icon: WrenchIcon, name: 'The shop’s tools'},
} as const;

export type BilledTask = keyof typeof SHOP;

type BillRouteProps = Readonly<{
  /** What holds the key, at the start of a sentence. */
  account: string;
  free: boolean;
  task: BilledTask;
}>;

/** The way of an answer in one line: the account, this page, the shop. */
export const BillRoute: FC<BillRouteProps> = ({account, free, task}) => {
  const stations = [
    {icon: KeyRoundIcon, name: account},
    {icon: PanelTopIcon, name: 'This page'},
    SHOP[task],
  ];

  return (
    <div className="flex flex-col gap-2">
      <div role="list" className="flex items-start justify-between gap-2">
        {stations.map(({icon: Icon, name}, index) => (
          <div
            key={index}
            role="listitem"
            className="flex min-w-0 flex-1 items-start gap-2"
          >
            {index > 0 ? (
              <ArrowLeftRightIcon
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0"
              />
            ) : null}
            <div className="flex min-w-0 grow flex-col items-center gap-1">
              <Icon aria-hidden="true" className="size-5" />
              <Text className="max-w-full text-center text-sm leading-tight wrap-break-word">
                {name}
              </Text>
            </div>
          </div>
        ))}
      </div>
      <Text variant="small">
        AI Connect carries the questions and the answers.{' '}
        {free ? 'TensorPass has the key' : 'The key stays with you'}, and
        Meridian has none.
      </Text>
    </div>
  );
};
