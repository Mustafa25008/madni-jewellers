import type { ReactNode } from "react";
import { Header, Footer } from "../../components/site";

export default function StoreLayout({ children }: { children: ReactNode }) {
  return <>
    <Header />
    <main id="main-content">{children}</main>
    <Footer />
  </>;
}
