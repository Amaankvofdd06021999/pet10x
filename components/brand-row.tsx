import { BrandLogo } from "@/components/brand-logo";

/**
 * The Pet10x logo at the top of a phone screen: the first row of every main
 * tab, on the page ground, scrolling away with the page. Hidden from `md` up,
 * where the logo heads the sidebar instead. No coloured band: the brand blue
 * stays on actions and the selected tab.
 */
export function BrandRow() {
  return (
    <div className="px-4 pb-2 pt-[max(0.75rem,env(safe-area-inset-top))] md:hidden">
      <BrandLogo className="h-7" />
    </div>
  );
}
