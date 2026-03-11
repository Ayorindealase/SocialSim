"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { LayoutDashboard, Layers, MessageSquare } from "lucide-react";

const NAV_ITEMS = [
  { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { href: "/scenarios", icon: Layers, label: "Scenarios" },
  { href: "/sessions", icon: MessageSquare, label: "Sessions" },
];

export function SidebarNav() {
  const pathname = usePathname();

  return (
    <nav className="flex-1 px-4 py-6 space-y-1.5">
      {NAV_ITEMS.map(({ href, icon: Icon, label }) => {
        const isActive =
          pathname === href || pathname.startsWith(href + "/");
        return (
          <Link
            key={href}
            href={href}
            className={`group flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
              isActive
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-400 hover:bg-white/5 hover:text-slate-200"
            }`}
          >
            <Icon
              size={16}
              className={`shrink-0 transition-colors ${
                isActive
                  ? "text-brand-600"
                  : "text-slate-500 group-hover:text-slate-300"
              }`}
            />
            <span className="truncate">{label}</span>
            {isActive && (
              <span className="ml-auto w-1.5 h-1.5 rounded-full bg-brand-500 shrink-0" />
            )}
          </Link>
        );
      })}
    </nav>
  );
}
