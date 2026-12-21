"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell, ChevronDown, ClipboardCheck, LayoutDashboard, Menu,
  MessageSquareText, QrCode, Settings, UserRound, Users, FileBarChart,
  AlertTriangle, X,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { useEffect } from "react";

const navigation = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Students", href: "/students", icon: Users },
  { name: "QR Attendance", href: "/qr-attendance", icon: QrCode },
  { name: "Attendance Records", href: "/attendance", icon: ClipboardCheck },
  { name: "Incomplete Attendance", href: "/incomplete-attendance", icon: AlertTriangle },
  { name: "SMS Notifications", href: "/sms", icon: MessageSquareText },
  { name: "Reports", href: "/reports", icon: FileBarChart },
  { name: "Settings", href: "/settings", icon: Settings },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [adminName, setAdminName] = useState("Admin User");

  useEffect(() => {
    if (pathname === "/login") return;
    fetch(`${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000"}/api/auth/me`, { credentials: "include" })
      .then(async (response) => {
        if (response.status === 401) {
          window.location.href = "/login";
          return;
        }
        const body = await response.json();
        if (body.admin) setAdminName(body.admin.fullName);
      })
      .catch(() => { window.location.href = "/login"; });
  }, [pathname]);

  if (pathname === "/login") return <>{children}</>;

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-[72px] items-center gap-3 border-b border-slate-200 px-6">
        <div className="grid h-10 w-10 place-items-center rounded-lg bg-[#2457A7] text-sm font-bold text-white">ALCI</div>
        <div>
          <div className="font-bold leading-tight text-[#142B4A]">ALCI Connect</div>
          <div className="text-xs text-[#8491A3]">School Administration</div>
        </div>
        <button className="ml-auto lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu"><X size={20}/></button>
      </div>
      <nav className="flex-1 space-y-1 px-3 py-5">
        {navigation.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link key={item.name} href={item.href} onClick={() => setOpen(false)}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                active ? "bg-[#EAF2FC] text-[#2457A7]" : "text-[#8491A3] hover:bg-slate-50 hover:text-[#202B3C]"
              }`}>
              <Icon size={19} strokeWidth={active ? 2.4 : 2}/>
              {item.name}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-slate-200 p-4">
        <div className="text-xs text-[#8491A3]">Phase 1 Prototype</div>
        <div className="mt-1 text-xs font-medium text-[#202B3C]">System operational</div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F5F7FA]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] border-r border-slate-200 bg-white lg:block">{sidebar}</aside>
      {open && <div className="fixed inset-0 z-50 lg:hidden">
        <button className="absolute inset-0 bg-slate-950/30" onClick={() => setOpen(false)} aria-label="Close menu"/>
        <aside className="relative h-full w-[248px] bg-white shadow-xl">{sidebar}</aside>
      </div>}
      <div className="lg:pl-[248px]">
        <header className="sticky top-0 z-30 flex h-[72px] items-center border-b border-slate-200 bg-white px-4 lg:px-8">
          <button className="mr-3 rounded-md p-2 hover:bg-slate-100 lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu size={21}/></button>
          <div className="hidden text-sm text-[#8491A3] sm:block">Asian Learning Center Inc.</div>
          <div className="ml-auto flex items-center gap-3">
            <button className="relative rounded-lg border border-slate-200 p-2 text-[#8491A3] hover:bg-slate-50" aria-label="Notifications">
              <Bell size={19}/>
              <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-red-500"/>
            </button>
            <div className="hidden h-8 w-px bg-slate-200 sm:block"/>
            <button className="flex items-center gap-2 rounded-lg p-1.5 hover:bg-slate-50">
              <div className="grid h-9 w-9 place-items-center rounded-full bg-[#EAF2FC] text-[#2457A7]"><UserRound size={18}/></div>
              <div className="hidden text-left sm:block"><div className="text-sm font-semibold">{adminName}</div><div className="text-xs text-[#8491A3]">Administrator</div></div>
              <ChevronDown className="hidden text-[#8491A3] sm:block" size={16}/>
            </button>
          </div>
        </header>
        <main className="p-4 md:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
