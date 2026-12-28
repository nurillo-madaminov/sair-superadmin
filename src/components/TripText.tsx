import { listItems, programme } from "@/domain/model";

/** A heading for each day, then one row per step: the time on the left, what happens beside it. */
export function Programme({ plan, day }: { plan: string; day: (n: number) => string }) {
  const days = programme(plan);
  if (!days.length) return <>—</>;
  return (
    <div className="grid gap-3">
      {days.map((steps, d) => (
        <div key={d}>
          <b className="mb-1 block">{day(d + 1)}</b>
          <ol>
            {steps.map((s, i) => (
              <li key={i} className="grid grid-cols-[52px_1fr] gap-2 border-t border-line py-1.5">
                <span className="font-bold text-teal">{s.time}</span>
                <span className="min-w-0 break-words">{s.what}</span>
              </li>
            ))}
          </ol>
        </div>
      ))}
    </div>
  );
}

export function Items({ text }: { text: string }) {
  const items = listItems(text);
  if (!items.length) return <>—</>;
  return (
    <ul className="list-disc pl-4">
      {items.map((x, i) => <li key={i} className="break-words">{x}</li>)}
    </ul>
  );
}
