/** Surface — A white (or dark) block of a screen, with its optional title row. */
import type { ReactNode } from 'react';

import { cn } from '../../lib/utils';

interface SurfaceProps {
  /** Block title (`h2`). */
  title?: string;
  /** Next to the title on the right: a link or a short action. */
  action?: ReactNode;
  className?: string;
  children: ReactNode;
  'data-testid'?: string;
}

/**
 * Block of content on a surface background, 22 px corners, no shadow.
 *
 * @param props - Title, action, classes, content and test id.
 * @returns The block.
 */
export const Surface = ({ title, action, className, children, ...rest }: SurfaceProps) => (
  <section
    data-testid={rest['data-testid']}
    className={cn('flex flex-col gap-3 rounded-block bg-surface p-4', className)}
  >
    {(title || action) && (
      <div className="flex items-baseline justify-between gap-3">
        {title && <h2 className="text-[19px] font-bold">{title}</h2>}
        {action}
      </div>
    )}
    {children}
  </section>
);

/**
 * A section of a screen without background: a title row above rows or cards.
 *
 * @param props - Title, action, classes, content and test id.
 * @returns The section.
 */
export const Section = ({ title, action, className, children, ...rest }: SurfaceProps) => (
  <section data-testid={rest['data-testid']} className={cn('flex flex-col gap-2.5', className)}>
    {(title || action) && (
      <div className="flex items-baseline justify-between gap-3 px-1">
        {title && <h2 className="text-[19px] font-bold">{title}</h2>}
        {action}
      </div>
    )}
    {children}
  </section>
);
