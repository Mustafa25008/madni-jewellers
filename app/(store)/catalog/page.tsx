import { Shop } from "../../../components/shop";
import Link from "next/link";
import { getCollection } from "../../../lib/store";

export const metadata = { title: "Shop | Madni Jeweller" };

export default async function Catalog({ searchParams }: {
  searchParams: Promise<{ category?: string; saved?: string; page?: string }>;
}) {
  const params = await searchParams;
  const page = typeof params.page === "string" && /^[1-9]\d{0,3}$/.test(params.page) ? Number(params.page) : 1;
  const collection = await getCollection(page);
  const category = typeof params.category === "string" ? params.category : "";
  const pageUrl = (number: number) => ({
    pathname: "/catalog", query: { category, saved: params.saved, page: number },
  });
  return <>
    <Shop key={category} {...collection} category={category} saved={params.saved === "1"} />
    {(page > 1 || collection.hasNextPage) && <nav className="container section" aria-label="Catalog pages">
      {page > 1 && <Link href={pageUrl(page - 1)}>Previous</Link>}
      {collection.hasNextPage && page < 9999 && <Link href={pageUrl(page + 1)}>Next</Link>}
    </nav>}
  </>;
}
