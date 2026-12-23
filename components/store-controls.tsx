"use client";
import {ChatBadge,useChatUnread} from "./chat-badge";
import Link from "next/link";
import { useEffect, useRef } from "react";
import {
  Package, MessageSquare,
  UserRound,
  LogOut,
  Menu,
  X,
  ChevronDown,
  Heart,
  ShoppingBag,
  Search,
  LockKeyhole,
  Minus,
  Plus,
} from "lucide-react";
import { useShopping } from "./shopping-provider";
import { logout } from "../app/actions";
import { SubmitButton } from "./submission";
import { Wordmark } from "./wordmark";

export function StoreMenu({ children, signedIn }: { signedIn:boolean; children: React.ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        aria-label="Open menu"
        className="plain storeMenu"
        onClick={() => dialog.current?.showModal()}
      >
        <Menu />
      </button>
      <dialog
        className="storeDrawer"
        ref={dialog}
        aria-label="Store navigation"
        onClick={(e) => {
          if (e.target === e.currentTarget || (e.target as Element).closest("a"))
            dialog.current?.close();
        }}
      >
        <div>
          <div className="storeDrawerHead">
            <div className="mjBrand"><Wordmark /></div>
            <button type="button" className="plain" aria-label="Close menu" onClick={() => dialog.current?.close()}>
              <X />
            </button>
          </div>
          {children}
          <Link href="/catalog#search">Search</Link>
          <Link href="/orders">My Orders</Link>
          <Link className="drawerInbox" href="/inquiries">My Inquiries{signedIn&&<ChatBadge/>}</Link>
          <Link href="/custom">Custom design</Link>
          <Link href="/#gold-rate">Gold rate</Link>
        </div>
      </dialog>
    </>
  );
}
function AccountSummary({name,avatar,initials}:{name:string;avatar?:string;initials?:string}){
  const unread=useChatUnread();
  return <summary aria-label={"Account for "+name+(unread?", "+unread+" unread messages":"")}>
    <i>{avatar?<img className="userPhoto" src={"/api/avatar?v="+avatar} alt=""/>:initials}
      {unread>0&&<b className="profileUnread" aria-hidden="true">{unread>99?"99+":unread}</b>}
    </i>
    <span>{name.split(" ")[0]}</span>
    <ChevronDown size={14}/>
  </summary>;
}
export function StoreControls({ name, avatar }: { name?: string; avatar?:string }) {
  const { cart, favourites: saved } = useShopping();
  const favourites = saved.length;
  const count = cart.reduce((n, i) => n + (i.quantity ?? 1), 0);
  const profile = useRef<HTMLDetailsElement>(null);
  const initials = name
    ?.trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  useEffect(() => {
    function dismiss(event: Event) {
      if (profile.current && !profile.current.contains(event.target as Node))
        profile.current.open = false;
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, []);

  return (
    <div className="actions storeActions">
      <Link href="/catalog#search" aria-label="Search">
        <Search />
      </Link>
      <Link
        href="/catalog?saved=1"
        title="Favourites"
        aria-label={"Favourites, " + favourites + " items"}
      >
        <Heart />
        {favourites > 0 && <b>{favourites}</b>}
      </Link>
      <Link href="/cart" aria-label={"Shopping cart, " + count + " items"}>
        <ShoppingBag />
        {count > 0 && <b>{count}</b>}
      </Link>
      {name ? (
        <details
          ref={profile}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.currentTarget.open = false;
              event.currentTarget.querySelector("summary")?.focus();
            }
          }}
          onClick={(event) => {
            if ((event.target as Element).closest("a")) event.currentTarget.open = false;
          }}
        >
          <AccountSummary name={name} avatar={avatar} initials={initials}/>
          <div className="panel">
            <Link href="/orders"><Package aria-hidden="true" />My Orders</Link>
            <Link href="/inquiries"><MessageSquare aria-hidden="true" />My Inquiries<ChatBadge/></Link>
            <Link href="/catalog?saved=1"><Heart aria-hidden="true" />Favourites</Link>
            <Link href="/orders?view=profile"><UserRound aria-hidden="true" />Profile</Link>
            <form action={logout}>
              <SubmitButton className="plain" waiting="Signing out…">
                <LogOut aria-hidden="true" />Log out
              </SubmitButton>
            </form>
          </div>
        </details>
      ) : (
        <>
          <Link className="button outline" href="/login">
            Login
          </Link>
          <Link className="button" href="/signup">
            Sign Up
          </Link>
        </>
      )}
    </div>
  );
}
export function Stepper({
  quantity,
  set,
  disabled = false,
}: {
  quantity: number;
  set: (n: number) => void;
  disabled?: boolean;
}) {
  return (
    <div className="stepper">
      <button
        type="button"
        aria-label="Decrease quantity"
        disabled={disabled || quantity <= 1}
        onClick={() => set(quantity - 1)}
      >
        <Minus />
      </button>
      {quantity}
      <button
        type="button"
        aria-label="Increase quantity"
        disabled={disabled || quantity >= 10}
        onClick={() => set(quantity + 1)}
      >
        <Plus />
      </button>
    </div>
  );
}
export function LoginPrompt({ close }: { close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  return (
    <dialog className="loginPrompt" ref={dialog} onClose={close} aria-label="Log in to continue">
      <LockKeyhole />
      <h2>Log in to continue</h2>
      <p>Create an account or log in to place your order. Your cart will be saved while you sign in.</p>
      <Link href="/login?next=checkout" className="button">
        Log In
      </Link>
      <Link href="/signup?next=checkout" className="button outline">
        Create an Account
      </Link>
      <button className="plain" onClick={close}>
        Continue browsing
      </button>
    </dialog>
  );
}
