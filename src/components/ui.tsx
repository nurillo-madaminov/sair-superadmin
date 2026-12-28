"use client";

import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from "react";

export const cx = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

const BUTTON = {
  primary: "bg-teal text-white rounded-2xl hover:bg-teal-dark",
  secondary: "bg-white border-[1.5px] border-ink rounded-2xl hover:bg-cream",
  quiet: "bg-white border border-line rounded-[14px] hover:border-field",
  danger: "bg-white border-[1.5px] border-danger text-danger rounded-2xl hover:bg-pink/40",
  dangerFill: "bg-danger text-white rounded-2xl",
  link: "text-teal",
};

export function Button({ variant = "secondary", className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof BUTTON }) {
  return <button type="button" className={cx("inline-flex min-h-12 items-center justify-center gap-2 px-5 font-bold disabled:opacity-45", BUTTON[variant], className)} {...props} />;
}

export const TONE = { amber: "bg-amber-light text-warn", mint: "bg-mint text-teal", pink: "bg-pink text-ink", sand: "bg-sand text-ink" };
export type Tone = keyof typeof TONE;

export const Pill = ({ tone, children }: { tone: Tone; children: ReactNode }) => (
  <span className={cx("flex-none rounded-[10px] px-2.5 py-1 text-[13px] font-bold whitespace-nowrap", TONE[tone])}>{children}</span>
);

export const Card = ({ className, ...props }: React.HTMLAttributes<HTMLElement>) => (
  <section className={cx("rounded-[22px] border border-line bg-white", className)} {...props} />
);

export const H2 = ({ className, children }: { className?: string; children: ReactNode }) => (
  <h2 className={cx("mb-3 font-display text-lg leading-tight font-bold", className)}>{children}</h2>
);

export function Header({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <header className="pt-6 pb-5 lg:pt-8">
      <h1 className="font-display text-[34px] leading-tight font-extrabold tracking-[-0.02em]">{title}</h1>
      <p className="mt-1 text-muted">{subtitle}</p>
    </header>
  );
}

export function Chips<T extends string>({ label, options, value, onChange }: { label: string; options: { id: T; label: string }[]; value: T; onChange: (id: T) => void }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={o.id === value} onClick={() => onChange(o.id)}
          className={cx("min-h-11 rounded-[22px] border px-4 font-bold", o.id === value ? "border-ink bg-ink text-cream" : "border-line bg-white")}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export const Avatar = ({ mark, color, className = "size-11 rounded-2xl text-base" }: { mark: string; color: string; className?: string }) => {
  // Dark text on light colours, white on dark ones.
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  const dark = r * 0.299 + g * 0.587 + b * 0.114 < 130;
  return <span aria-hidden="true" className={cx("flex flex-none items-center justify-center font-display font-extrabold", className)} style={{ background: color, color: dark ? "#fff" : "#1d1b16" }}>{mark}</span>;
};

export const Note = ({ tone, title, children }: { tone: Tone; title: string; children?: ReactNode }) => (
  <div className={cx("mt-4 rounded-[18px] px-4 py-3.5 text-ink", TONE[tone].split(" ")[0])}>
    <b className="block">{title}</b>
    <span className="text-sm">{children}</span>
  </div>
);

export const Facts = ({ items }: { items: [string, ReactNode][] }) => (
  <dl className="grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-[170px_1fr] sm:gap-y-2.5">
    {items.map(([a, b]) => (
      <div key={a} className="contents">
        <dt className="text-muted">{a}</dt>
        <dd className="whitespace-pre-line">{b}</dd>
      </div>
    ))}
  </dl>
);

/** A native dialog: the browser traps focus and closes it on Escape. */
export function Modal({ label, onClose, className, children }: { label: string; onClose: () => void; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    const before = document.activeElement as HTMLElement | null;
    dialog.showModal();
    return () => {
      dialog.close();
      before?.focus();
    };
  }, []);
  return (
    <dialog ref={ref} aria-label={label} onCancel={(e) => { e.preventDefault(); onClose(); }}
      className={cx("m-auto max-w-[calc(100vw-32px)] rounded-[28px] bg-white p-7 text-ink backdrop:bg-ink/45", className ?? "w-[520px]")}>
      {children}
    </dialog>
  );
}
