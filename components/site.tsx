import Link from "next/link";
import { cookies } from "next/headers";

export const categories = ["Necklaces", "Rings", "Bangles", "Earrings", "Bridal"];

export function Icon({ name }: { name: string }) {
  return <img src={`/icons/${name}.svg`} alt="" />;
}

function Logo() {
  return <Link className="logo" href="/"><Icon name="Gem" /><span>MADNI<small>JEWELLER</small></span></Link>;
}

export async function Header() {
  const signedIn = (await cookies()).has("mj-session");
  return <header>
    <div className="announcement">Fine gold &amp; diamond jewellery <span>•</span> Pakistan</div>
    <div className="container navbar">
      <Logo />
      <nav aria-label="Store">
        <Link href="/">Home</Link><Link href="/catalog">Shop</Link>
        {categories.map(name => <Link key={name} href={`/catalog?category=${name}`}>{name}</Link>)}
      </nav>
      <div className="actions">
        <Link href="/catalog#search" aria-label="Search"><Icon name="Search" /></Link>
        <Link href="/cart" aria-label="Shopping bag"><Icon name="Bag" /></Link>
        {signedIn ? <Link className="button" href="/orders">My Orders</Link> : <>
          <Link className="button outline" href="/login">Login</Link>
          <Link className="button" href="/signup">Sign Up</Link>
        </>}
      </div>
    </div>
  </header>;
}

export function Footer() {
  return <footer><div className="container">
    <div className="footer-grid">
      <div><Logo /><p>Fine gold and diamond jewellery, crafted with care and priced transparently.</p></div>
      <div><strong>Shop</strong>{categories.map(name => <Link key={name} href={`/catalog?category=${name}`}>{name}</Link>)}</div>
      <div><strong>Customer Care</strong><Link href="/orders">My Orders</Link><Link href="/cart">Shopping Bag</Link><Link href="/catalog?saved=1">Saved pieces</Link></div>
      <div><strong>Visit Us</strong>Sarafa Bazaar, Lahore<br />Mon – Sat, 11am – 9pm</div>
    </div>
    <div className="copyright">© 2026 Madni Jeweller. All rights reserved.</div>
  </div></footer>;
}
