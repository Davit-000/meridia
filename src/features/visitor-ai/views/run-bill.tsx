import type {FC} from 'react';
import type {BilledTask} from '#/features/visitor-ai/views/bill-route';
import type {Answerer} from '#/features/visitor-ai/utils/answerer';
import type {ModelRequest} from '#/integrations/ai-connect/trace';
import type {AnsweredBy} from '#/integrations/ai-connect/use-visitor-ai';

import {Text} from '#/components/common/text';
import {requestsInWords} from '#/features/visitor-ai/utils/answerer';
import {billOf} from '#/features/visitor-ai/utils/bill';
import {AT_SCALE} from '#/features/visitor-ai/utils/cost-at-scale';
import {BillCard} from '#/features/visitor-ai/views/bill-card';
import {BillRoute} from '#/features/visitor-ai/views/bill-route';
import {CostTable} from '#/features/visitor-ai/views/cost-table';
import {ExampleBill} from '#/features/visitor-ai/views/example-bill';
import {QuickstartLink} from '#/features/visitor-ai/views/quickstart-link';

const count = (value: number) => value.toLocaleString('en-US');

/** A phone has room for the end of the bill, and the rest is a press away. */
const hasRoom = () => window.matchMedia('(min-width: 48rem)').matches;

type RunBillProps = Readonly<{
  task: BilledTask;
  answerer: Answerer;
  by?: AnsweredBy;
  requests: ReadonlyArray<ModelRequest>;
  /** How long it took, where that was measured. */
  ms?: number;
}>;

/**
 * What a game or a plan took and who paid, once it is finished. The shop adds it
 * up, and no AI does. Only a run that ended with a result has one.
 */
export const RunBill: FC<RunBillProps> = ({task, ms, ...run}) => {
  const bill = billOf(run);
  if (!bill) return <ExampleBill requests={run.requests.length} />;

  return (
    <BillCard
      label="The bill"
      toggle="The bill"
      startsOpen={hasRoom()}
      summary={
        <>
          <Text variant="price">Meridian paid $0.00</Text>
          <Text className="text-sm">{bill.payer}</Text>
        </>
      }
    >
      <Text className="text-sm tabular-nums">
        {requestsInWords(bill.requests, run.answerer)}
        {bill.tokens
          ? `, ${count(bill.tokens.input)} tokens in, ${count(bill.tokens.output)} out`
          : null}
        {ms === undefined ? null : `, ${(ms / 1000).toFixed(1)} s`}
      </Text>
      {bill.tokens ? (
        <CostTable
          title={`${count(AT_SCALE)} ${task}s like this, on a site’s own key`}
          tokens={bill.tokens}
        />
      ) : (
        <Text className="text-sm">
          {bill.account} did not report the tokens, so there is no cost to work
          out.
        </Text>
      )}
      <BillRoute
        account={bill.account}
        free={run.answerer === 'free'}
        task={task}
      />
      <QuickstartLink />
    </BillCard>
  );
};
