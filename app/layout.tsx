import { Feedback } from "../components/feedback";
import type { ReactNode } from "react";
import "@fontsource-variable/inter";
import "@fontsource-variable/playfair-display";
import "./globals.css";
import "./interface.css";

export const metadata = { title: "Madni Jeweller", icons: { icon: "/icons/Gem.svg" } };

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en" id="madni"><body>
    <a className="skip-link" href="#main-content">Skip to content</a>
    {children}
    <Feedback />
  </body></html>;
}
