import { perTola } from "../../lib/gold";
import { backendGet } from "../../lib/backend";
import Link from "next/link";
import { Icon } from "../../components/site";
import { CategoryLoop } from "../../components/category-loop";
import { getCollection, getCategories } from "../../lib/store";
import { ProductGrid } from "../../components/product-card";
import { ProductImage } from "../../components/product-image";

const benefits = [
  [
    "Shield1",
    "Certified Purity",
    "Every piece is hallmarked and comes with an authenticity certificate.",
  ],
  ["Card", "Transparent Pricing", "Price shown as gold value + making charges, based on today’s rate."],
  ["Lock1", "Flexible payments", "Choose from available payment methods at checkout."],
  ["Truck1", "Nationwide Delivery", "Doorstep delivery across Pakistan."],
];

export default async function Home() {
  const [collection, categories, response] = await Promise.all([getCollection(), getCategories(), backendGet("/api/products/info/rate")]);
  const rate = response?.ok ? await response.json().catch(() => null) : null;
  const price = Number.isFinite(rate?.value) && rate.value > 0 ? perTola(rate,"22K") : null;
  const updated = new Date(rate?.updatedAt ?? "");
  const day = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Karachi", day:"numeric", month:"short", year:"numeric" });
  const stamp = Number.isFinite(updated.getTime()) ? day.format(updated) : "";
  const today = stamp === day.format(new Date());
  const bridalName=categories.find(c=>c.original==="Bridal")?.name;
  const necklaceName=categories.find(c=>c.original==="Necklaces")?.name;
  const hero = collection.items.find((item) => item.imageUrl && item.category === necklaceName);
  const bridal = collection.items.find((item) => item.imageUrl && item.category === bridalName);
  return (
    <>
      <section className="container hero">
        <div>
          <small>Handcrafted gold &amp; diamond jewellery</small>
          <h1>Timeless jewellery <br />for life’s most <br />precious moments</h1>
          <p>
            Discover certified gold, diamond and bridal collections with transparent pricing
            and flexible payment options.
          </p>
          <div className="actions">
            <Link className="button" href="/catalog">
              Shop Collection <Icon name="Right" />
            </Link>
            <Link className="button outline" href={bridalName?"/catalog?category="+encodeURIComponent(bridalName):"/custom"}>
              {bridalName?"Explore "+bridalName:"Custom order"}
            </Link>
          </div>
          <div id="assurances" className="trust">
            <span>
              <Icon name="Shield" />
              Certified purity
            </span>
            <span>
              <Icon name="Lock" />
              Secure payment
            </span>
          </div>
        </div>
        <div className="arch">
          {hero ? <ProductImage product={hero} priority sizes="(max-width:760px) 92vw, 475px" /> : <Icon name="Gem1" />}
          <div className="heroRate" id="gold-rate">
            <div>
              <span>{today ? "Today’s 22K rate" : "22K gold rate / tola"}</span>
              <strong>{price ? "Rs. " + price.toLocaleString("en-US") : "Unavailable"}</strong>
            </div>
            {price && <div className="rateStamp" title={stamp ? "Updated " + stamp : undefined}>
              {today ? "Per tola" : stamp || "Per tola"}
            </div>}
          </div>
        </div>
      </section>
      {categories.length>0 && <section className="container section">
        <small>Collections</small>
        <div className="row">
          <h2>Shop by category</h2>
          <Link href="/catalog" aria-label="View all jewellery">
            View all <Icon name="Right1" />
          </Link>
        </div>
        <CategoryLoop key={JSON.stringify(categories.map(c=>c.name))}>
          {categories.map(({name,imageUrl,fallbackUrl,count}, index) => {
            const cover=imageUrl || fallbackUrl || collection.items.find(item=>item.category===name && item.imageUrl)?.imageUrl;
            return (
              <Link href={`/catalog?category=${encodeURIComponent(name)}`} key={name} draggable={false}>
                <div className={`tone${index}`}>
                  {cover ? (
                    <ProductImage product={{name,imageUrl:cover}} width={384} sizes="(max-width:760px) 28vw, 200px" />
                  ) : (
                    <Icon name="Gem2" />
                  )}
                </div>
                {name === "Bridal" ? "Bridal Sets" : name}
                <span>{count ?? collection.items.filter((item) => item.category === name).length} designs</span>
              </Link>
            );
          })}
        </CategoryLoop>
      </section>}
      <section className="container section">
        <small>Just in</small>
        <div className="row">
          <h2>New arrivals</h2>
          <Link href="/catalog">
            View all <Icon name="Right1" />
          </Link>
        </div>
        <ProductGrid
          {...collection}
          items={[...collection.items]
            .sort((a, b) => Number(!!b.arrival) - Number(!!a.arrival))
            .slice(0, 4)}
        />
      </section>
      <section className="bespoke">
        <div className="container banner">
          <div>
            <small>Bridal &amp; custom orders</small>
            <h2>Designing something truly special?</h2>
            <p>
              Share your design idea and our master craftsmen will quote and create it for you. Bridal
              sets, custom rings and more.
            </p>
            <Link className="button customDesign" href="/custom">
              Request a Custom Design
            </Link>
          </div>
          <div className="banner-art">
            {bridal ? <ProductImage product={bridal} /> : <Icon name="Gem4" />}
          </div>
        </div>
      </section>
      <section id="benefits" className="container section benefits">
        <h2>Why shop with Madni Jeweller</h2>
        <div className="grid">
          {benefits.map(([icon, title, copy]) => (
            <article key={title}>
              <div>
                <Icon name={icon} />
              </div>
              <h3>{title}</h3>
              <p>{copy}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
