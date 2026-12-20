import { Wordmark } from "../../components/wordmark";
import { Menu, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

export function Brand() {
  return (
    <div className="mjBrand">
      <Wordmark />
    </div>
  );
}


export function AdminNavigation({ children, alerts, dismiss }: {
  children: ReactNode; alerts: ReactNode; dismiss: () => void;
}) {
  const drawer = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const desktop = matchMedia("(min-width: 1025px)");
    const close = () => drawer.current?.close();
    desktop.addEventListener("change", close);
    return () => desktop.removeEventListener("change", close);
  }, []);

  return <>
    {children}
    <div className="mobileBar">
      <button type="button" aria-label="Open navigation" aria-controls="adminMenu"
        aria-expanded={open} aria-haspopup="dialog" onClick={() => {
          dismiss();
          drawer.current?.showModal();
          setOpen(true);
        }}><Menu /></button>
      <Brand />
      {alerts}
    </div>
    <dialog ref={drawer} id="adminMenu" className="adminDrawer" aria-label="Admin menu"
      onClose={() => setOpen(false)}
      onClick={event => {
        if (event.target === event.currentTarget || (event.target as Element).closest("a"))
          drawer.current?.close();
      }}>
      <button type="button" className="closeMenu" aria-label="Close navigation"
        onClick={() => drawer.current?.close()}><X /></button>
      {children}
    </dialog>
  </>;
}
