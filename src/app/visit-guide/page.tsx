import { notFound } from "next/navigation";
import { Guide } from "@/visits/Guide";
export default function Page() {
  if (process.env.NEXT_PUBLIC_JESS_PREVIEW === "off") notFound();
  return <Guide />;
}
