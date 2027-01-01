import { Guide } from "@/visits/Guide";
export default function Page() {
  return <Guide live={process.env.VERCEL_ENV === "production"} />;
}
