import Link from "next/link";

export default function NotFound() {
  return (
    <section className="mx-auto mt-10 max-w-xl border-t border-shop-line py-8">
      <p className="label-caps text-practical">Cruiser Copilot · 404</p>
      <h1 className="mt-2 text-3xl">Page unavailable</h1>
      <p className="mt-3 text-shop-muted">
        Check the link or return to the truck to find an assembly.
      </p>
      <Link className="btn-primary mt-6" href="/">
        Return to truck
      </Link>
    </section>
  );
}
