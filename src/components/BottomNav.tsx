"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Calculator,
  CalendarDays,
  Layers,
  ShieldCheck,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Calculator", icon: Calculator },
  { href: "/compare/", label: "Compare", icon: Layers },
  { href: "/score/", label: "Score", icon: ShieldCheck },
  { href: "/calendar/", label: "Calendar", icon: CalendarDays },
  { href: "/guide/", label: "Guide", icon: BookOpen },
] as const;

function isRouteActive(pathname: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/" || pathname === "";
  }
  return pathname.startsWith(href.replace(/\/$/, ""));
}

export function TopNavLinks() {
  const pathname = usePathname() || "/";
  return (
    <nav aria-label="Primary navigation" className="hidden items-center gap-1 sm:flex">
      {NAV_ITEMS.map((item) => {
        const active = isRouteActive(pathname, item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition ${
              active
                ? "bg-teal-50 text-teal-800 ring-1 ring-teal-200"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function BottomNav() {
  const pathname = usePathname() || "/";

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom,0px)] backdrop-blur sm:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5">
        {NAV_ITEMS.map((item) => {
          const active = isRouteActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-[56px] select-none flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-semibold transition ${
                active ? "text-teal-700" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Icon
                className={`h-5 w-5 ${active ? "stroke-[2.4]" : "stroke-[1.8]"}`}
                aria-hidden="true"
              />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
