import type {FC} from 'react';

import {Text} from '#/components/common/text';
import {STUDY_ANSWER} from '#/features/visitor-ai/data/model-prices';
import {requestsInWords} from '#/features/visitor-ai/utils/answerer';
import {AT_SCALE} from '#/features/visitor-ai/utils/cost-at-scale';
import {BillCard} from '#/features/visitor-ai/views/bill-card';
import {CostTable} from '#/features/visitor-ai/views/cost-table';
import {QuickstartLink} from '#/features/visitor-ai/views/quickstart-link';

type ExampleBillProps = Readonly<{
  /** What the script was asked. Rules in the page take none. */
  requests: number;
}>;

/** After fixed rules, which cost nobody anything: an example, and called one. */
export const ExampleBill: FC<ExampleBillProps> = ({requests}) => {
  const {input, output} = STUDY_ANSWER;

  return (
    <BillCard
      label="No bill"
      toggle="See an example bill"
      startsOpen={false}
      summary={
        <Text variant="small">
          {requests > 0 ? `${requestsInWords(requests, 'scripted')}. ` : null}
          Fixed rules answered. No model ran, so there is no bill.
        </Text>
      }
    >
      <Text className="text-sm">
        An example, and not what happened here: a question answered from
        documents. On the benchmark in TensorPass’s cost study, it takes{' '}
        {input.toLocaleString('en-US')} tokens in and{' '}
        {output.toLocaleString('en-US')} out on average. When the visitor’s own
        AI account answers, the site pays $0.00.
      </Text>
      <CostTable
        title={`${AT_SCALE.toLocaleString('en-US')} such answers, on a site’s own key`}
        tokens={STUDY_ANSWER}
      />
      <QuickstartLink />
    </BillCard>
  );
};
