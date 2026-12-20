import { Shop } from "../../../components/shop";
import { getCollection } from "../../../lib/store";

export const metadata = { title: "Shop | Madni Jeweller" };

export default async function Catalog({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; saved?: string }>;
}) {
  const params = await searchParams;
  const category = typeof params.category === "string" ? params.category : "";
  const collection = await getCollection();
  return (
    <Shop
      key={category + params.saved}
      {...collection}
      category={category}
      saved={params.saved === "1"}
    />
  );
}
