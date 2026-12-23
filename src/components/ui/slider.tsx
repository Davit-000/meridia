"use client"

import * as React from "react"
import { cn } from "cn"
import { Slider as SliderPrimitive } from "radix-ui"

function Slider({
  className,
  defaultValue,
  value,
  min = 0,
  max = 100,
  // The knob has the role of a slider, so it needs the name and the words.
  "aria-label": label,
  "aria-valuetext": valueText,
  // How long the knob takes to a new value that nobody drags it to.
  paceMs = 0,
  tone = "primary",
  style,
  ...props
}: React.ComponentProps<typeof SliderPrimitive.Root> & {
  paceMs?: number
  tone?: "primary" | "foreground"
}) {
  const _values = React.useMemo(
    () =>
      Array.isArray(value)
        ? value
        : Array.isArray(defaultValue)
          ? defaultValue
          : [min, max],
    [value, defaultValue, min, max]
  )

  return (
    <SliderPrimitive.Root
      data-slot="slider"
      data-tone={tone}
      defaultValue={defaultValue}
      value={value}
      min={min}
      max={max}
      style={{ ...style, "--pace": `${paceMs}ms` } as React.CSSProperties}
      className={cn(
        "group/slider relative flex w-full touch-none items-center select-none data-[disabled]:opacity-50 data-[orientation=vertical]:h-full data-[orientation=vertical]:min-h-44 data-[orientation=vertical]:w-auto data-[orientation=vertical]:flex-col",
        "[&>span]:transition-[left] [&>span]:duration-(--pace) [&>span]:ease-in-out",
        className
      )}
      {...props}
    >
      <SliderPrimitive.Track
        data-slot="slider-track"
        className={cn(
          "relative grow overflow-hidden rounded-full bg-muted data-[orientation=horizontal]:h-1.5 data-[orientation=horizontal]:w-full data-[orientation=vertical]:h-full data-[orientation=vertical]:w-1.5"
        )}
      >
        <SliderPrimitive.Range
          data-slot="slider-range"
          className={cn(
            "absolute bg-primary transition-[right] duration-(--pace) ease-in-out group-data-[tone=foreground]/slider:bg-foreground data-[orientation=horizontal]:h-full data-[orientation=vertical]:w-full"
          )}
        />
      </SliderPrimitive.Track>
      {Array.from({ length: _values.length }, (_, index) => (
        <SliderPrimitive.Thumb
          data-slot="slider-thumb"
          aria-label={label}
          aria-valuetext={valueText}
          key={index}
          className="relative block size-4 after:absolute after:-inset-2 shrink-0 rounded-full border border-primary bg-white group-data-[tone=foreground]/slider:border-foreground shadow-sm ring-ring/50 transition-[color,box-shadow] hover:ring-4 focus-visible:ring-4 focus-visible:outline-hidden disabled:pointer-events-none disabled:opacity-50"
        />
      ))}
    </SliderPrimitive.Root>
  )
}

export { Slider }
