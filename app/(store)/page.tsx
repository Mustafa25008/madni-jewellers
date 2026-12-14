import Link from "next/link";
import { Icon, categories } from "../../components/site";
import { getCollection } from "../../lib/store";
import { ProductGrid } from "../../components/product-card";
import { ProductImage } from "../../components/product-image";

const benefits = [
  ["Shield1", "Certified Purity", "Every piece is hallmarked and comes with an authenticity certificate."],
  ["Card", "Transparent Pricing", "Price shown as gold value + making charges, based on today’s rate."],
  ["Lock1", "Flexible payments", "Choose from available payment methods at checkout."],
  ["Truck1", "Insured Delivery", "Fully insured doorstep delivery across Pakistan."],
];

export default async function Home() {
  const collection = await getCollection();
  const hero = collection.items.find(item => item.imageUrl && item.category === "Necklaces");
  const bridal = collection.items.find(item => item.imageUrl && item.category === "Bridal");
  return <>
    <section className="container hero">
      <div>
        <small>Handcrafted gold &amp; diamond jewellery</small>
        <h1>Timeless jewellery for life’s most precious moments</h1>
        <p>Discover gold, diamond and bridal collections with transparent pricing.</p>
        <div className="actions">
          <Link className="button" href="/catalog">Shop Collection <Icon name="Right" /></Link>
          <Link className="button outline" href="/catalog?category=Bridal">Explore Bridal</Link>
        </div>
        <div className="trust"><span><Icon name="Shield" />Certified purity</span><span><Icon name="Truck" />Insured delivery</span><span><Icon name="Lock" />Secure payment</span></div>
      </div>
      <div className="arch">{hero ? <ProductImage product={hero} priority /> : <Icon name="Gem1" />}</div>
    </section>
    <section className="container section">
      <small>Collections</small><h2>Shop by category</h2>
      <div className="categories">{categories.map((name, index) => {
        const piece = collection.items.find(item => item.category === name && item.imageUrl);
        return (
        <Link href={`/catalog?category=${name}`} key={name}>
          <div className={`tone${index}`}>{piece ? <ProductImage product={piece} /> : <Icon name="Gem2" />}</div>
          {name === "Bridal" ? "Bridal Sets" : name}
        </Link>);
      })}</div>
    </section>
    <section className="container section">
      <small>Just in</small>
      <div className="row"><h2>New arrivals</h2><Link href="/catalog">View all <Icon name="Right1" /></Link></div>
      <ProductGrid {...collection} items={collection.items.slice(0, 4)} />
    </section>
    <section className="bespoke">
      <div className="container banner">
        <div><small>Bridal &amp; custom orders</small><h2>Designing something truly special?</h2>
          <p>Share your design idea and our master craftsmen will quote and create it for you. Bridal sets, custom rings and more.</p>
          <Link className="button" href="/custom">Request a Custom Design</Link>
        </div>
        <div className="banner-art">{bridal ? <ProductImage product={bridal} /> : <Icon name="Gem4" />}</div>
      </div>
    </section>
    <section className="container section benefits"><h2>Why shop with Madni Jeweller</h2>
      <div className="grid">{benefits.map(([icon, title, copy]) =>
        <article key={title}><div><Icon name={icon} /></div><h3>{title}</h3><p>{copy}</p></article>)}</div>
    </section>
  </>;
}
