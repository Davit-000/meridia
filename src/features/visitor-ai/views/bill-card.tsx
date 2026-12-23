import type {FC, ReactNode} from 'react';

import {useState} from 'react';
import {ChevronDownIcon} from 'lucide-react';

import {Button} from '#/components/ui/button';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '#/components/ui/collapsible';

type BillCardProps = Readonly<{
  /** Its name for a screen reader. */
  label: string;
  /** What can be read while it is closed. */
  summary: ReactNode;
  /** On the button that opens it. */
  toggle: string;
  startsOpen: boolean;
  children: ReactNode;
}>;

/** The paper of a bill: the end of it on top, and the rest to unfold. */
export const BillCard: FC<BillCardProps> = ({
  label,
  summary,
  toggle,
  startsOpen,
  children,
}) => {
  const [open, setOpen] = useState(startsOpen);

  return (
    <Collapsible
      open={open}
      onOpenChange={setOpen}
      role="region"
      aria-label={label}
      className="rounded-lg border bg-card px-4 py-3 wrap-anywhere"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <div className="min-w-0">{summary}</div>
        <CollapsibleTrigger asChild>
          <Button
            variant="link"
            className="group/toggle h-8 gap-1 p-0 text-sm has-[>svg]:px-0"
          >
            {toggle}
            <ChevronDownIcon className="group-data-[state=open]/toggle:rotate-180" />
          </Button>
        </CollapsibleTrigger>
      </div>
      <CollapsibleContent>
        <div className="flex flex-col gap-3 pt-3">{children}</div>
      </CollapsibleContent>
    </Collapsible>
  );
};
