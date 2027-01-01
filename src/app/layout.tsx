import { Shell } from "@/visits/Shell";
import { BookOpenCheck } from "lucide-react";
import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import { GarageNotice } from "@/components/records/Owner";
import { Navigation } from "@/components/Navigation";
import { Disclaimer } from "@/components/Disclaimer";

export const metadata: Metadata = {
  title: "Cruiser Copilot",
  description:
    "Explore the 80 Series Land Cruiser, compare builds, plan service and troubleshoot diesel symptoms.",
};

export const viewport: Viewport = {
  themeColor: "#252321",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <Shell
          site={
            <div className="mx-auto flex min-h-dvh w-full max-w-[1680px] flex-col px-2.5 pb-7 sm:px-6">
              <Navigation />
              <GarageNotice />
              <main className="flex-1">{children}</main>

              <Disclaimer />
              <Link
                href="/review"
                className="mt-3 self-end flex items-center gap-2 text-xs text-shop-muted hover:text-shop-text"
              >
                <BookOpenCheck size={14} /> Evidence review
              </Link>
            </div>
          }
        >
          {children}
        </Shell>
      </body>
    </html>
  );
}
