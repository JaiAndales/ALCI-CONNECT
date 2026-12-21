import type { ReactNode } from "react";

export function PageHeading({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div><h1 className="text-2xl font-bold text-[#202B3C]">{title}</h1>{subtitle && <p className="mt-1 text-sm text-[#8491A3]">{subtitle}</p>}</div>
      {action}
    </div>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-xl border border-slate-200 bg-white ${className}`}>{children}</section>;
}

export function Badge({ children, tone = "gray" }: { children: ReactNode; tone?: "green"|"blue"|"amber"|"red"|"gray" }) {
  const tones = {
    green: "bg-emerald-50 text-emerald-700",
    blue: "bg-blue-50 text-blue-700",
    amber: "bg-amber-50 text-amber-700",
    red: "bg-red-50 text-red-700",
    gray: "bg-slate-100 text-slate-600",
  };
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${tones[tone]}`}>{children}</span>;
}

export function Button({ children, variant = "primary", className = "", type = "button", onClick }: { children: ReactNode; variant?: "primary"|"secondary"|"ghost"; className?: string; type?: "button"|"submit"; onClick?: () => void }) {
  const styles = {
    primary: "bg-[#2457A7] text-white hover:bg-[#1d4788]",
    secondary: "border border-slate-200 bg-white text-[#202B3C] hover:bg-slate-50",
    ghost: "text-[#2457A7] hover:bg-[#EAF2FC]",
  };
  return <button type={type} onClick={onClick} className={`inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition ${styles[variant]} ${className}`}>{children}</button>;
}
