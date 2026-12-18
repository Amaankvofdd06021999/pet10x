import * as React from 'react'
import { Slot, Slottable } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { Loader2 } from 'lucide-react'

import { cn } from '@/lib/utils'
import { loadingProps } from '@/lib/loading-props'
import { buttonType } from '@/lib/button-type'

/*
 * The one button: a pill, as in the brand kit. Five looks, three sizes. One
 * primary (blue) button per screen; everything beside it is secondary.
 *
 * Focus: the ring is the dark foreground, offset from the button. The brand
 * ring colour is the button's own fill, so a blue ring on a blue button would
 * be invisible, on exactly the buttons that matter most.
 */
const PRIMARY =
  'bg-primary text-primary-foreground font-semibold hover:bg-primary-hover'
const SECONDARY =
  'border border-border bg-card text-foreground font-semibold hover:bg-muted'
const QUIET = 'text-foreground font-semibold hover:bg-muted'
// A filter rather than an opacity tint (`/90`), which would let the card
// show through and is the kind of modifier eslint-rules/no-raw-colors.js bans.
const DANGER =
  'bg-destructive text-destructive-foreground font-semibold hover:brightness-95'
const LINK = 'text-foreground font-semibold underline underline-offset-4 decoration-1 hover:decoration-2'

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-background aria-invalid:border-destructive",
  {
    variants: {
      variant: {
        primary: PRIMARY,
        secondary: SECONDARY,
        quiet: QUIET,
        danger: DANGER,
        link: LINK,
      },
      size: {
        sm: 'h-9 gap-1.5 px-4 text-meta has-[>svg]:px-3.5',
        md: 'min-h-11 px-5 text-body has-[>svg]:px-4.5',
        lg: 'min-h-13 px-6 text-body has-[>svg]:px-5.5',
        // Square icon buttons, used by the primitives (calendar, carousel,
        // input-group, pagination) and dense rows.
        icon: 'size-9',
        'icon-sm': 'size-8',
        'icon-lg': 'size-10',
      },
    },
    // A link sits flush with the text around it at any size.
    compoundVariants: [{ variant: 'link', class: 'h-auto min-h-0 rounded-sm px-0 has-[>svg]:px-0' }],
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
)

type ButtonProps = React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
    /** Shows the spinner, sets aria-busy and disables the button. */
    loading?: boolean
  }

function Button({
  className,
  variant,
  size,
  asChild = false,
  loading = false,
  disabled,
  type,
  children,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot : 'button'

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      type={buttonType(asChild, type)}
      {...loadingProps(loading, disabled)}
      {...props}
    >
      {loading && <Loader2 className="animate-spin" aria-hidden="true" />}
      {/* Slottable so asChild still hands the child element the classes. */}
      <Slottable>{children}</Slottable>
    </Comp>
  )
}

export { Button, buttonVariants }
export type { ButtonProps }
