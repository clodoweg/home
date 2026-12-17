/** PendingScreen — Stand-in for a screen of the redesign not built yet; removed once every screen exists. */

/**
 * Title of a screen still to come.
 *
 * @param props - The screen title.
 * @returns The title alone.
 */
export const PendingScreen = ({ title }: { title: string }) => (
  <h1 className="px-1 pt-2 text-[34px] leading-[38px] font-extrabold tracking-tight">{title}</h1>
);
