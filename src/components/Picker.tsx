import type { ReactNode } from "react";
import { cx, Pill, type Tone } from "./ui";

/** A list on the left, the picked item on the right. */
export function Split({ items, empty, children }: {
  items: { id: string; title: string; sub: string; picture: ReactNode; status: string; tone: Tone; on: boolean; pick: () => void }[];
  empty: string;
  children: ReactNode;
}) {
  return (
    <div className="mt-4 grid items-start gap-5 xl:grid-cols-[390px_1fr]">
      <div className="grid max-h-[40dvh] gap-2.5 overflow-auto xl:max-h-none">
        {items.map((r) => (
          <button key={r.id} type="button" aria-pressed={r.on} onClick={r.pick} className={cx("flex w-full items-center gap-3 rounded-[20px] border-[1.5px] p-3 text-left", r.on ? "border-teal bg-mint" : "border-line bg-white")}>
            {r.picture}
            <span className="min-w-0 flex-1">
              <b className="block">{r.title}</b>
              <span className="text-sm text-muted">{r.sub}</span>
            </span>
            <Pill tone={r.tone}>{r.status}</Pill>
          </button>
        ))}
        {!items.length && <div role="status" className="rounded-[18px] bg-mint p-4 font-bold">{empty}</div>}
      </div>
      {children}
    </div>
  );
}
