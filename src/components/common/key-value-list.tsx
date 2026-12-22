import type {FC, ReactNode} from 'react';

type FactsProps = Readonly<{facts: Readonly<Record<string, ReactNode>>}>;

export const Facts: FC<FactsProps> = ({facts}) => (
  <dl className="max-w-2xl">
    {Object.entries(facts).map(([name, value]) => (
      <div
        key={name}
        className="grid grid-cols-[7rem_1fr] gap-4 border-b py-2.5 sm:grid-cols-[12rem_1fr]"
      >
        <dt className="text-muted-foreground">{name}</dt>
        <dd>{value}</dd>
      </div>
    ))}
  </dl>
);
