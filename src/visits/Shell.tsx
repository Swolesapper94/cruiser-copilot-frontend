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
  return usePathname().startsWith("/customer/") ? children : site;
}
