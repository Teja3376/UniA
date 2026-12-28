import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"

import { Spinner } from "@/components/ui/spinner"

// UniA's button. The names differ from stock shadcn: primary = default, md = default size.
const buttonVariants = cva(
  "group/button relative inline-flex shrink-0 items-center justify-center rounded-md border border-transparent font-medium whitespace-nowrap transition-[color,background-color,border-color,box-shadow] duration-150 outline-none select-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-55 aria-busy:cursor-progress aria-disabled:not-aria-busy:pointer-events-none aria-disabled:not-aria-busy:opacity-55 motion-reduce:transition-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        primary:
          "bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-pressed",
        secondary:
          "border-action-border bg-action text-action-foreground hover:bg-action-hover active:bg-action-pressed aria-expanded:bg-action-hover",
        outline:
          "border-input bg-transparent text-foreground hover:border-brand hover:bg-accent active:bg-secondary aria-expanded:bg-accent",
        ghost:
          "text-foreground hover:bg-accent active:bg-secondary aria-expanded:bg-accent",
        destructive:
          "bg-danger text-primary-foreground hover:bg-danger-hover active:bg-danger-pressed",
        success:
          "border-pass/50 bg-pass-soft text-pass hover:border-pass hover:bg-[color-mix(in_oklab,var(--pass-soft),var(--pass)_10%)] active:bg-pass-soft active:border-pass/70",
        warning:
          "border-warning/50 bg-warning-soft text-warning hover:border-warning hover:bg-[color-mix(in_oklab,var(--warning-soft),var(--warning)_10%)] active:bg-warning-soft active:border-warning/70",
        link: "text-brand underline-offset-4 hover:underline",
      },
      size: {
        lg: "h-11 gap-2 px-5 text-base",
        md: "h-10 gap-2 px-4 text-sm",
        sm: "h-8 gap-1.5 rounded-sm px-3 text-sm",
        xs: "h-7 gap-1 rounded-sm px-2 text-xs [&_svg:not([class*='size-'])]:size-3.5",
        "icon-lg": "size-11 [&_svg:not([class*='size-'])]:size-5",
        "icon-md": "size-10",
        "icon-sm": "size-8 rounded-sm",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
)

type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
    // Busy: keeps its width and focus, and ignores presses. Not for asChild links.
    loading?: boolean
    fullWidth?: boolean
    leadingIcon?: React.ReactNode
    trailingIcon?: React.ReactNode
  }

function Button({
  className,
  variant = "primary",
  size = "md",
  asChild = false,
  loading = false,
  fullWidth = false,
  leadingIcon,
  trailingIcon,
  onClick,
  children,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button"
  // With an icon the spinner takes its place; without one it sits over the label, which stays readable to screen readers.
  const covered = loading && !leadingIcon

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      aria-busy={loading || undefined}
      aria-disabled={loading || undefined}
      className={cn(buttonVariants({ variant, size }), fullWidth && "w-full", className)}
      // preventDefault also stops a submit button, including Enter in a field.
      onClick={loading ? (event) => event.preventDefault() : onClick}
      {...props}
    >
      {loading && <Spinner role={undefined} aria-label={undefined} aria-hidden className={covered ? "absolute" : undefined} />}
      {!loading && leadingIcon}
      {asChild ? <Slot.Slottable>{children}</Slot.Slottable> : covered ? <span className="inline-flex items-center gap-[inherit] opacity-0">{children}</span> : children}
      {trailingIcon}
    </Comp>
  )
}

export { Button, buttonVariants, type ButtonProps }
