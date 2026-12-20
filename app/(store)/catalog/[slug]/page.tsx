import { shopper } from "../../../../lib/shopper";
import { Specs, PieceInfo } from "../../../../components/piece-info";
import { money } from "../../../../lib/bag";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Gallery } from "../../../../components/gallery";
import { Purchase, ProductGrid } from "../../../../components/product-card";
import { productSlug } from "../../../../lib/catalog";
import { getPiece, getCollection } from "../../../../lib/store";

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (slug.length > 100 || !productSlug.test(slug)) notFound();
  const [result, collection, user] = await Promise.all([getPiece(slug), getCollection(), shopper()]);
  if (result === null) notFound();
  if (!result) return <section className="container section">Product temporarily unavailable</section>;
  const { product, preview } = result;
  const related = collection.items.filter((item) => item.slug !== slug).slice(0, 4);
  return (
    <section className="container section">
      <div className="crumb">
        <Link href="/">Home</Link> › <Link href="/catalog">Shop</Link> › {product.name}
      </div>
      <article className="detail">
        <Gallery key={slug} product={product} />
        <div>
          {preview && <p>Design preview · Sample product</p>}
          <small>{product.category}</small>
          <h1>{product.name}</h1>

          <h2>
            {product.price === undefined
              ? "Price on request"
              : "Rs. " + product.price.toLocaleString("en-US")}
          </h2>
          {product.autoPrice && product.price != null && (
            <div className="breakdown">
              <small>Price breakdown</small>
              <div>
                Gold value {product.weight} g{" "}
                <b>{money(product.price - (product.charges || 0) - (product.stonePrice || 0))}</b>
              </div>
              <div>
                Making charges <b>{money(product.charges || 0)}</b>
              </div>
              {!!product.stonePrice && (
                <div>
                  {product.stone || "Stone"} <b>{money(product.stonePrice)}</b>
                </div>
              )}
              <div>
                Total <strong>{money(product.price)}</strong>
              </div>
            </div>
          )}
          <Specs item={product} />
          {product.demo && (
            <p className="notice">
              Sample design · Illustrative photo
              {typeof product.photoSource === "string" &&
                product.photoSource.startsWith("https://unsplash.com/photos/") && (
                  <>
                    {" "}
                    ·{" "}
                    <a href={product.photoSource} target="_blank" rel="noopener noreferrer">
                      Photo credit
                    </a>
                  </>
                )}
            </p>
          )}
          <Purchase signedIn={!!user} product={product} />
          <div className="trust">
            Insured delivery{" "}
            {product.allowCod && " · COD available"}
          </div>
        </div>
      </article>
      <PieceInfo item={product} />
      {related.length > 0 && (
        <div className="section">
          <h2>You may also like</h2>
          <ProductGrid {...collection} items={related} />
        </div>
      )}
    </section>
  );
}
