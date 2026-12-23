import { Wordmark } from "./wordmark";
import { StoreLinks } from "./store-links";
import Link from "next/link";
import { shopper } from "../lib/shopper";
import { StoreControls, StoreMenu } from "./store-controls";

import { getCategories } from "../lib/store";

export function Icon({ name }: { name: string }) {
  return <img src={`/icons/${name}.svg`} alt="" />;
}

export function Logo() {
  return (
    <Link className="logo" href="/">
      <Wordmark />
    </Link>
  );
}

export async function Header() {
  const [user,list] = await Promise.all([shopper(),getCategories()]);
  const categories=list.filter(c=>["Necklaces","Rings","Bangles","Earrings","Bridal"].includes(c.original??"") && c.name.length<=14).map(c=>c.name);
  const links = <StoreLinks categories={categories} />;
  return (
    <header>
      <div className="container navbar">
        <StoreMenu signedIn={!!user}>{links}</StoreMenu>
        <Logo />
        {links}
        <StoreControls avatar={user?.avatar} name={user?.name} />
      </div>
    </header>
  );
}

export async function Footer() {
  const categories=(await getCategories()).map(c=>c.name);
  return (
    <footer>
      <div className="container">
        <div className="footer-grid">
          <div>
            <Logo />
            <p>Fine gold and diamond jewellery, crafted with care and priced transparently.</p>
          </div>
          <div>
            <strong>Shop</strong>
            {categories.map((name) => (
              <Link key={name} href={`/catalog?category=${encodeURIComponent(name)}`}>
                {name}
              </Link>
            ))}
          </div>
          <div>
            <strong>Customer Care</strong>
            <Link href="/orders">My Orders</Link>
            <Link href="/inquiries">My Inquiries</Link>
            <Link href="/#benefits">Shipping &amp; Delivery</Link>
            <Link href="/#gold-rate">Gold Rate</Link>
            <Link href="/custom">Custom Orders</Link>
            <Link href="/inquiries">Contact Us</Link>
            <Link href="/catalog?saved=1">Favourites</Link>
          </div>
          <div>
            <strong>Visit Us</strong>Sarafa Bazaar, Lahore
            <br />
            Mon – Sat, 11am – 9pm
          </div>
        </div>
        <div className="copyright">
          © 2026 Madni Jeweller. All rights reserved.
          <span>Cash on Delivery · Bank Transfer · JazzCash · Easypaisa</span>
        </div>
      </div>
    </footer>
  );
}
