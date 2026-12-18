import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@/lib/utils'

/*
 * Status and tags, in two looks.
 *
 * A status (success, warning, danger, info, idle) is a small solid dot and a word,
 * with no pill around it: the dot carries the tone, the word stays dark. A
 * badge that leads with an icon of its own drops the dot. `neutral` and
 * `brand` are tags, so they keep a quiet pill.
 */
const badgeVariants = cva(
  'group/badge inline-flex items-center justify-center gap-1 rounded-full border border-transparent text-caption font-medium text-foreground w-fit whitespace-nowrap shrink-0 [&>svg]:size-3 [&>svg]:pointer-events-none overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2',
  {
    variants: {
      variant: {
        neutral: 'bg-muted px-2 py-0.5',
        brand: 'border-border bg-card px-2 py-0.5',
        idle: 'gap-1.5',
        success: 'gap-1.5 [&>svg]:text-success',
        warning: 'gap-1.5 [&>svg]:text-warning',
        danger: 'gap-1.5 [&>svg]:text-destructive',
        info: 'gap-1.5 [&>svg]:text-info',
      },
    },
    defaultVariants: {
      variant: 'neutral',
    },
  },
)

/**
 * The data layer speaks in tones (`lib/data/appointment-labels.ts`,
 * `lib/data/owner-bills.ts`): good / warn / bad. This is the one place they
 * become Badge variants.
 */
export type Tone = 'neutral' | 'good' | 'warn' | 'bad' | 'info' | 'accent'

export const TONE_VARIANT = {
  neutral: 'idle',
  good: 'success',
  warn: 'warning',
  bad: 'danger',
  info: 'info',
  accent: 'brand',
} as const satisfies Record<Tone, string>

const DOT: Record<string, string> = {
  neutral: 'bg-muted-foreground',
  idle: 'bg-muted-foreground',
  brand: 'bg-primary',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-destructive',
  info: 'bg-info',
}

function Badge({
  className,
  variant,
  dot = false,
  asChild = false,
  children,
  ...props
}: React.ComponentProps<'span'> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean; dot?: boolean }) {
  const Comp = asChild ? Slot : 'span'
  const isStatus = variant === 'success' || variant === 'warning' || variant === 'danger' || variant === 'info' || variant === 'idle'

  return (
    <Comp
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    >
      {(dot || isStatus) && !asChild && (
        <span aria-hidden="true" className={cn('size-2 shrink-0 rounded-full group-has-[>svg]/badge:hidden', DOT[variant ?? 'neutral'])} />
      )}
      {children}
    </Comp>
  )
}

export { Badge, badgeVariants }
