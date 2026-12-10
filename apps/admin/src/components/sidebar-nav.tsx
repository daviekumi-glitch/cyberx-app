"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import type { NavItem } from "@/permissions/navigation";
import { cn } from "@/lib/utils";

export function SidebarNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Sections" className="flex flex-col gap-1">
      {items.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "group relative flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm transition-colors",
              active
                ? "bg-primary/10 font-medium text-primary ring-1 ring-inset ring-primary/25"
                : "text-content-secondary hover:bg-surface-raised hover:text-content",
            )}
          >
            <span className="truncate">{item.label}</span>
            {item.status === "placeholder" ? (
              <Badge tone="neutral" className="shrink-0 px-1.5 py-0 text-[10px] uppercase tracking-wide">
                Soon
              </Badge>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
