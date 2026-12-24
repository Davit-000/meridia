import type {FC, ReactNode} from 'react';

import {Skeleton} from '#/components/ui/skeleton';
import {cn} from '#/utils/cn';

type SkeletonOfProps = Readonly<{
  className?: string;
  /** What will stand here, or the same with sample words. Nobody sees it. */
  children: ReactNode;
}>;

/** A skeleton as large as what takes its place, so that nothing moves then. */
export const SkeletonOf: FC<SkeletonOfProps> = ({className, children}) => (
  <Skeleton aria-hidden="true" className={cn('w-fit *:invisible', className)}>
    <div>{children}</div>
  </Skeleton>
);
