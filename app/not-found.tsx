import Link from "next/link";

export default function NotFound() {
  return (
    <section className="container section">
      <h1>Page not found</h1>
      <Link href="/catalog">Browse the catalog</Link>
    </section>
  );
}
