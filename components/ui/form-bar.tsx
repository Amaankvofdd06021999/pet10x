import type { ReactNode } from 'react'

/** The main action of a form or step: pinned to the bottom on a phone, in
 *  the page on anything wider. The caller's column needs `flex-1 flex-col`. */
export function FormBar({ children }: { children: ReactNode }) {
  return (
    <div className="sticky bottom-0 z-30 -mx-4 mt-auto border-t border-border bg-card px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 md:static md:mx-0 md:mt-8 md:border-0 md:bg-transparent md:p-0">
      {children}
    </div>
  )
}
