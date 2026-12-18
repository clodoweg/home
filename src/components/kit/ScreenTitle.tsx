/** ScreenTitle — The big title of a screen, with an optional line under it. */
import type { ReactNode } from 'react';

/**
 * `h1` of a screen.
 *
 * @param props - Title and optional subtitle.
 * @returns The title block.
 */
export const ScreenTitle = ({ children, subtitle }: { children: ReactNode; subtitle?: string }) => (
  <div className="flex flex-col gap-1 px-1">
    <h1 className="text-[34px] leading-[38px] font-extrabold tracking-[-0.02em]">{children}</h1>
    {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
  </div>
);
