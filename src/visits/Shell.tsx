"use client";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
export function Shell({
  children,
  site,
}: {
  children: ReactNode;
  site: ReactNode;
}) {
  const path = usePathname();
  return path.startsWith("/customer/") || path === "/visit-guide"
    ? children
    : site;
}
