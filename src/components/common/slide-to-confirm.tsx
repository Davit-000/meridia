import type {FC, PointerEvent} from 'react';

import {Slider} from '#/components/ui/slider';
import {cn} from '#/utils/cn';

const END = 100;
/** A thumb seldom reaches the very end. */
const FAR_ENOUGH = 94;

type SlideToConfirmProps = Readonly<{
  label: string;
  /** From 0 to 100. The owner keeps it, to show the slide elsewhere too. */
  value: number;
  onValueChange: (value: number) => void;
  onConfirm: () => void;
  disabled?: boolean;
  className?: string;
}>;

/**
 * A slide to the end confirms, and letting go before that takes it back. A tap
 * beside the knob does nothing, so nobody confirms by accident. Offer a button
 * as well: not everyone can slide.
 */
export const SlideToConfirm: FC<SlideToConfirmProps> = ({
  label,
  value,
  onValueChange,
  onConfirm,
  disabled = false,
  className,
}) => {
  const onlyTheKnob = (event: PointerEvent<HTMLElement>) => {
    const knob = (event.target as Element).closest('[data-slot=slider-thumb]');
    if (!knob) event.stopPropagation();
  };

  return (
    <div
      data-slot="slide-to-confirm"
      className={cn('relative', className)}
      onPointerDownCapture={onlyTheKnob}
    >
      <Slider
        aria-label={label}
        value={[value]}
        max={END}
        step={1}
        disabled={disabled}
        onValueChange={([next = 0]) => onValueChange(next)}
        onValueCommit={([reached = 0]) => {
          if (reached >= FAR_ENOUGH) {
            onValueChange(END);
            onConfirm();
          } else {
            onValueChange(0);
          }
        }}
        className="**:data-[slot=slider-range]:bg-lamp/35 **:data-[slot=slider-thumb]:size-12 **:data-[slot=slider-thumb]:border-0 **:data-[slot=slider-thumb]:bg-lamp **:data-[slot=slider-thumb]:shadow-[0_0_24px] **:data-[slot=slider-thumb]:shadow-lamp/60 **:data-[slot=slider-track]:border **:data-[slot=slider-track]:bg-background/60 data-[orientation=horizontal]:**:data-[slot=slider-track]:h-14"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center pl-12 font-semibold"
        style={{opacity: 1 - value / 60}}
      >
        {label}
      </span>
    </div>
  );
};
