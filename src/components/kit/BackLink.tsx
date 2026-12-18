/** BackLink — « ‹ Maison » link at the top of a screen opened from another one. */

/**
 * Link back to the screen this one was opened from.
 *
 * @param props - Target hash and the name of that screen.
 * @returns The link.
 */
export const BackLink = ({ href, label }: { href: string; label: string }) => (
  <a
    href={href}
    className="-ml-1 inline-flex min-h-11 items-center gap-1 self-start px-1 text-[15px] font-semibold text-accent no-underline"
  >
    <span aria-hidden="true">‹</span> {label}
  </a>
);
