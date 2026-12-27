"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLinks({ items }: { items: { href: string; label: string }[] }) {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="flex gap-1 overflow-x-auto px-3 pb-3 md:block md:space-y-1">
      {items.map((item) => {
        const active = path === item.href || (item.href !== "/student" && path.startsWith(item.href));
        return (
          <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined}
            className={`block whitespace-nowrap rounded-lg px-3 py-2 text-sm ${active ? "bg-accent-soft font-medium text-accent" : "text-ink hover:bg-canvas"}`}>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
