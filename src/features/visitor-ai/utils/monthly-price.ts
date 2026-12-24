import type {PlanPrice} from '@tensorpass/aiconnect';

/** "$20 a month", from the smallest unit of the currency. */
export const monthlyPrice = ({amount, currency}: PlanPrice) => {
  const format = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    trailingZeroDisplay: 'stripIfInteger',
  });
  const {maximumFractionDigits: digits = 2} = format.resolvedOptions();
  return `${format.format(amount / 10 ** digits)} a month`;
};
