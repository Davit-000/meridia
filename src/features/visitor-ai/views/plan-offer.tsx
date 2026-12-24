import type {FC} from 'react';
import type {WalletFailureCode} from '@tensorpass/aiconnect';

import {useState} from 'react';
import {useAiConnect} from '@tensorpass/aiconnect-react';

import {ErrorAlert} from '#/components/common/error-alert';
import {ExternalLink} from '#/components/common/external-link';
import {Text} from '#/components/common/text';
import {Button} from '#/components/ui/button';
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from '#/components/ui/item';
import {usePlansQuery} from '#/features/visitor-ai/queries/use-plans-query';
import {monthlyPrice} from '#/features/visitor-ai/utils/monthly-price';
import {openBillingPage} from '#/features/visitor-ai/utils/open-billing-page';

/** Refusals of a TensorPass account that has no plan, or none any more. */
const NO_PLAN: ReadonlySet<string> = new Set<WalletFailureCode>([
  'plan_inactive',
  'free_week_used',
]);

const PLANS_URL = 'https://plan.tensorpass.app';

const Offer: FC = () => {
  const {client, openPicker} = useAiConnect();
  // Null for an account in the wallet, which has its plans there.
  const [access] = useState(() => client.planAccess());
  const {data, isError} = usePlansQuery(access);
  const [failed, setFailed] = useState(false);

  const choose = (plan: string) => {
    if (!access) return;
    setFailed(false);
    openBillingPage(access, plan).catch(() => setFailed(true));
  };
  const useAnother = async () => {
    await client.disconnect();
    openPicker();
  };

  return (
    <div
      role="region"
      aria-label="Your TensorPass plan"
      className="flex flex-col items-start gap-3"
    >
      {data?.status === 'active' ? (
        <Text role="status" className="text-sm font-semibold">
          Your plan is active. Ask again whenever you like.
        </Text>
      ) : null}
      {data && data.status !== 'active' ? (
        <ItemGroup className="w-full gap-2">
          {data.plans.map(({id, name, price}) => (
            <Item key={id} role="listitem" variant="outline" size="sm">
              <ItemContent>
                <ItemTitle>{name}</ItemTitle>
                {price ? (
                  <ItemDescription>{monthlyPrice(price)}</ItemDescription>
                ) : null}
              </ItemContent>
              <ItemActions>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => choose(id)}
                >
                  Choose {name}
                </Button>
              </ItemActions>
            </Item>
          ))}
        </ItemGroup>
      ) : null}
      {failed ? (
        <ErrorAlert>
          TensorPass did not open its page for this plan. Try again.
        </ErrorAlert>
      ) : null}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        {access === null || isError ? (
          <ExternalLink href={PLANS_URL} target="_blank" rel="noopener">
            See the plans at TensorPass
          </ExternalLink>
        ) : null}
        <Button
          type="button"
          variant="link"
          className="h-auto p-0"
          onClick={() => void useAnother()}
        >
          Use another AI
        </Button>
      </div>
    </div>
  );
};

type PlanOfferProps = Readonly<{
  /** Why the last question was refused, as `useVisitorAi` and `useAiChat` say. */
  refusal: WalletFailureCode | null | undefined;
}>;

/**
 * The way on for a TensorPass account without a plan: its plans, or another AI.
 * It stands below the words of the failure, and is nothing for any other one.
 */
export const PlanOffer: FC<PlanOfferProps> = ({refusal}) => {
  const {state} = useAiConnect();
  return refusal && NO_PLAN.has(refusal) && state.status === 'connected' ? (
    <Offer />
  ) : null;
};
