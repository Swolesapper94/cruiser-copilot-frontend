import { notFound } from "next/navigation";
import { Portal } from "@/visits/Portal";
export const metadata = {
  title: "Your visit · Goode’s Offroad",
  robots: { index: false, follow: false },
};
export default function CustomerEstimate() {
  if (process.env.NEXT_PUBLIC_JESS_PREVIEW === "off") notFound();
  return <Portal />;
}
