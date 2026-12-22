import type {FC, ReactNode} from 'react';

import {useId} from 'react';

import {Heading} from '#/components/common/heading';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '#/components/ui/card';

type SectionCardProps = Readonly<{
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}>;

/** A card that is a named part of the page, with its title in the outline. */
export const SectionCard: FC<SectionCardProps> = ({
  title,
  description,
  action,
  footer,
  children,
}) => {
  const titleId = useId();

  return (
    <Card role="region" aria-labelledby={titleId}>
      <CardHeader>
        <CardTitle>
          <Heading level={2} size="card" id={titleId}>
            {title}
          </Heading>
        </CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
        {action ? <CardAction>{action}</CardAction> : null}
      </CardHeader>
      <CardContent>{children}</CardContent>
      {footer ? <CardFooter>{footer}</CardFooter> : null}
    </Card>
  );
};
