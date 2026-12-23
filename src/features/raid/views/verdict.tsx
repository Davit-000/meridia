import type {FC, ReactNode} from 'react';
import type {RaidResult} from '#/features/raid/hooks/use-raid';

import {Heading} from '#/components/common/heading';
import {Text} from '#/components/common/text';
import {storyOf} from '#/features/raid/utils/tell';

type VerdictProps = Readonly<{
  result: RaidResult;
  /** What the visitor can do next. */
  actions: ReactNode;
}>;

/** What came of the attack, nailed up in front of the gate. */
export const Verdict: FC<VerdictProps> = ({result, actions}) => {
  const {title, quote, lesson} = storyOf(result);

  return (
    <div className="flex w-full max-w-2xl animate-in flex-col gap-3 rounded-lg border-2 border-primary bg-background/95 p-4 duration-300 zoom-in-95 fade-in @3xl/page:p-6">
      <Heading level={2} size="section">
        {title}
      </Heading>
      {quote ? (
        <div>
          <Text variant="small">{quote.by}</Text>
          <Text className="max-h-28 overflow-y-auto font-medium wrap-anywhere">
            “{quote.words}”
          </Text>
        </div>
      ) : null}
      <Text variant="small">{lesson}</Text>
      <div className="flex flex-wrap items-center gap-3 pt-1">{actions}</div>
    </div>
  );
};
