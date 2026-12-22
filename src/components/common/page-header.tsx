import type {FC, ReactNode} from 'react';

import {Heading} from '#/components/common/heading';
import {Text} from '#/components/common/text';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '#/components/ui/breadcrumb';

type PageHeaderProps = Readonly<{
  title: string;
  description?: ReactNode;
  /** The link to the page this one belongs to. */
  parent?: ReactNode;
  action?: ReactNode;
}>;

export const PageHeader: FC<PageHeaderProps> = ({
  title,
  description,
  parent,
  action,
}) => (
  <div className="flex flex-col gap-3.5">
    {parent ? (
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>{parent}</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{title}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
    ) : null}
    <Heading level={1} size="page">
      {title}
    </Heading>
    {description ? <Text variant="lead">{description}</Text> : null}
    {action}
  </div>
);
