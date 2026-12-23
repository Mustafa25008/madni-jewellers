"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "./feedback";
import { syncShopping } from "../app/actions";
import { readList } from "../lib/bag";
import type { Product } from "../lib/catalog";

type Lists = { cart: Product[]; favourites: string[]; revision?: number };
type Edit = { kind: "cart"; cart: Product[]; notice?:string } | { kind: "favourite"; item: Product; active: boolean };
type Store = Lists & {
  account: boolean;
  ready: boolean;
  busy: boolean;
  isPending: (kind: Edit["kind"], slug:string) => boolean;
  change: (edit: Edit) => Promise<boolean>;
  refresh: () => void;
};
const ShoppingContext = createContext<Store | null>(null);
export function useShopping() {
  const context = useContext(ShoppingContext);
  if (!context) throw new Error("Store unavailable");
  return context;
}
function guestLists(): Lists {
  return { cart: readList("bag"), favourites: readList("saved").map((p) => p.slug) };
}
function updateGuest(edit: Edit) {
  if (edit.kind === "cart") {
    const lines = new Map(readList("bag").map((p) => [p.slug, p]));
    for (const p of edit.cart) {
      if (p.quantity === 0) lines.delete(p.slug);
      else lines.set(p.slug, p);
    }
    localStorage.setItem("bag", JSON.stringify([...lines.values()]));
  } else {
    const saved = readList("saved").filter((p) => p.slug !== edit.item.slug);
    if (edit.active) saved.push(edit.item);
    localStorage.setItem("saved", JSON.stringify(saved));
  }
}
function touches(edit: Edit, kind: Edit["kind"], slug: string) {
  return edit.kind === kind && (edit.kind === "cart"
    ? edit.cart.some(item => item.slug === slug)
    : edit.item.slug === slug);
}

// Reapply outstanding edits over the latest confirmed server snapshot.
function applyEdit(lists: Lists, edit: Edit): Lists {
  if (edit.kind === "favourite") {
    const saved = new Set(lists.favourites);
    if (edit.active) saved.add(edit.item.slug);
    else saved.delete(edit.item.slug);
    return { ...lists, favourites: [...saved] };
  }
  const cart = new Map(lists.cart.map(item => [item.slug, item]));
  for (const item of edit.cart) {
    if (item.quantity === 0) cart.delete(item.slug);
    else cart.set(item.slug, item);
  }
  return { ...lists, cart: [...cart.values()] };
}

function lines(cart: Product[]) {
  return cart.map((p) => ({ slug: p.slug, quantity: p.quantity ?? 1 }));
}

export function ShoppingProvider({ session, children }: { session: string; children: ReactNode }) {
  const account = session !== "guest";
  const [lists, setLists] = useState<Lists>({ cart: [], favourites: [] });
  const [ready, setReady] = useState(false);
  const [pending, setPending] = useState<Edit[]>([]);
  const visible = useMemo(() => pending.reduce(applyEdit, lists), [pending, lists]);
  const isPending = (kind: Edit["kind"], slug: string) => pending.some(edit => touches(edit, kind, slug));
  const busy = pending.length > 0;
  const [error, report] = useState("");
  const locked = useRef(new Set<Edit>());
  const tail = useRef(Promise.resolve());
  const expired = useRef(false);
  const queuedRead = useRef(false);
  const channel = useRef<BroadcastChannel | null>(null);
  const router = useRouter();
  const path = usePathname();

  const persist = useCallback(
    async (edit?: Edit) => {
      if (expired.current) return false;
      const guest = account && !edit ? guestLists() : { cart: [], favourites: [] };
      const merging = account && !edit && !!(guest.cart.length || guest.favourites.length);
      const writing = !!edit || merging;

      try {
        if (!account) {
          if (edit) updateGuest(edit);
          setLists(guestLists());
        } else {
          const change = merging
            ? { kind: "merge", cart: lines(guest.cart), favourites: guest.favourites }
            : edit?.kind === "cart"
              ? { kind: "cart", cart: lines(edit.cart) }
              : edit
                ? { kind: "favourite", slug: edit.item.slug, active: edit.active }
                : undefined;
          const result = await syncShopping(session, change);

          if (result.status === 401) {
            expired.current = true;
            setPending([]);
            setLists({ cart: [], favourites: [] });
            setReady(false);
            report("Your session changed. Please sign in again.");
            router.refresh();
            return false;
          }
          if (!result.data) throw Error();
          if (merging) {
            if (guest.cart.length) localStorage.removeItem("bag");
            if (guest.favourites.length) localStorage.removeItem("saved");
          }
          setLists(result.data);
          if (writing) channel.current?.postMessage({ session });
        }
        setReady(true);
        report("");
        if(edit?.kind==="favourite")toast(edit.active?"Added to favourites.":"Removed from favourites.");
        if(edit?.kind==="cart")toast(edit.cart[0]?.quantity===0?"Removed from cart.":edit.notice??"Cart updated.");
        return true;
      } catch {
        if (edit) {
          const label = edit.kind === "favourite" ? edit.item.name : edit.cart[0]?.name;
          toast("Could not save " + (label || "your changes") + ". Please try again.", true);
        } else {
          report(merging
            ? "Your guest items are still on this device. Retry to sync them."
            : "Could not sync your cart and favourites. Please retry.");
        }
        return false;
      }
    },
    [account, session, router],
  );

  // Each write returns the entire cart and favourites. Keep responses ordered
  // while rendering unrelated product changes immediately.
  const change = useCallback((edit: Edit) => {
    const products = edit.kind === "cart" ? edit.cart : [edit.item];
    if (!ready || products.some(p => [...locked.current].some(e => touches(e, edit.kind, p.slug)))) {
      return Promise.resolve(false);
    }
    if (!account) return persist(edit);
    locked.current.add(edit);
    setPending(previous => [...previous, edit]);
    const task = tail.current.then(() => persist(edit)).finally(() => {
      locked.current.delete(edit);
      setPending(previous => previous.filter(item => item !== edit));
    });
    tail.current = task.then(() => {}, () => {});
    return task;
  }, [account, persist, ready]);

  const refresh = useCallback(() => {
    if (queuedRead.current) return;
    queuedRead.current = true;
    tail.current = tail.current.then(async () => {
      queuedRead.current = false;
      await persist();
    });
  }, [persist]);
  useEffect(() => {
    if ("BroadcastChannel" in window) {
      const bus = new BroadcastChannel("mj-store");
      channel.current = bus;
      bus.onmessage = (event) => {
        if (event.data?.session !== session) {
          router.refresh();
          return;
        }
        if (!event.data?.login) refresh();
      };
      bus.postMessage({ session, login: true });
    }
    function storage(event: StorageEvent) {
      if (!account && (event.key === "bag" || event.key === "saved" || event.key === null)) refresh();
    }
    function resume(event: PageTransitionEvent) {
      if (event.persisted) refresh();
    }
    window.addEventListener("storage", storage);
    window.addEventListener("focus", refresh);
    window.addEventListener("pageshow", resume);
    return () => {
      window.removeEventListener("storage", storage);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("pageshow", resume);
      channel.current?.close();
      channel.current = null;
    };
  }, [session, account, router, refresh]);
  useEffect(() => {
    refresh();
  }, [refresh, path]);

  return (
    <ShoppingContext.Provider value={{ ...visible, account, ready, busy, isPending, change, refresh }}>
      {error && (
        <div role="alert" className="container">
          {error}{" "}
          <button data-action="secondary" onClick={refresh} disabled={busy}>
            Retry
          </button>
        </div>
      )}
      {children}
    </ShoppingContext.Provider>
  );
}
