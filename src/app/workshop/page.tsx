import { notFound } from "next/navigation";
import { Shop } from "@/visits/Shop";
export default function Workshop() {
  if (process.env.NEXT_PUBLIC_JESS_PREVIEW === "off") notFound();
  return <Shop />;
}
