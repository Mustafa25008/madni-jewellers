import "./store.css";
import { ShoppingProvider } from "../../components/shopping-provider";
import { shoppingSession } from "../../lib/shopping-session";
import type { ReactNode } from "react";
import { Header, Footer } from "../../components/site";

export default async function StoreLayout({ children }: { children: ReactNode }) {
  const { key } = await shoppingSession();
  return (
    <div className="store">
      <ShoppingProvider key={key} session={key}>
        <Header />
        <main id="main-content">{children}</main>
        <Footer />
      </ShoppingProvider>
    </div>
  );
}
