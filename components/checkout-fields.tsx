"use client";

import { AddressFields } from "./address-fields";
import { Steps, Summary } from "./store-summary";
import { Truck, MapPin, CreditCard, LockKeyhole, Upload } from "lucide-react";
import { namePattern, emailPattern } from "../lib/validation";
import type { Shopper } from "../lib/shopper";
import { SubmitButton } from "./submission";
import { useEffect, useState } from "react";
import { mobilePattern } from "../lib/validation";
import { useShopping } from "./shopping-provider";
import { useBag } from "./use-bag";
import { PaymentDestination, type ReceivingAccount } from "./receiving";

export function OrderConfirmation({ slugs }: { slugs: string[] }) {
  const { refresh } = useShopping();
  useEffect(() => {
    const key = "checkout:" + [...slugs].sort().join(",");
    if (sessionStorage.getItem(key)) {
      refresh();
      sessionStorage.removeItem(key);
    }
  }, [slugs, refresh]);
  return null;
}

export function CheckoutFields({
  accounts,
  user,
}: {
  accounts: ReceivingAccount[];
  user: Shopper | null;
}) {
  const { items, message, busy, revision } = useBag();
  const [useSaved,setSaved]=useState(true);
  const saved=user?.shipping;
  const [delivery, ship] = useState("Home");
  const cod = items.length > 0 && items.every((item) => item.allowCod === true);
  const [selected, choose] = useState("");
  const method = selected || (cod ? "COD" : (accounts[0]?.method ?? ""));
  const chosen = accounts.find((a) => a.method === method);
  const [id, setId] = useState("");
  useEffect(() => {
    if (!items.length) return;
    const bag = items;
    const key =
      "checkout:" +
      bag
        .map((item) => item.slug)
        .sort()
        .join(",");
    const requestId = sessionStorage.getItem(key) ?? crypto.randomUUID();
    sessionStorage.setItem(key, requestId);
    setId(requestId);
  }, [items]);
  if (message) return <p role="status">{message}</p>;
  if (items.length > 30) return <p>Please reduce your cart to 30 different pieces per order.</p>;
  if (!items.length) return <p>Your bag is empty.</p>;
  if (items.some((item) => !item.price)) return <p>Request a quote before ordering these pieces.</p>;
  if (!cod && !accounts.length)
    return <p>No payment method is available for this bag. Please contact the store.</p>;
  const total = items.reduce((sum, item) => sum + (item.price ?? 0) * (item.quantity ?? 1), 0);
  return (
    <>
      <Steps />
      <div className="split checkout">
        <div className="stack">
          {items.map((item) => (
            <div key={item.slug} hidden>
              <input type="hidden" name="slug" value={item.slug} />
              <input type="hidden" name="quantity" value={item.quantity ?? 1} />
            </div>
          ))}
          <input type="hidden" name="cartRevision" value={revision} />
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="total" value={total} />
          <div className="panel ship">
            <h2>Shipping information</h2>
            <div className="duo">
              <label>
                Full name
                <input
                  name="recipient"
                  required
                  autoComplete="name"
                  maxLength={100}
                  pattern={namePattern}
                  defaultValue={user?.name}
                />
              </label>
              <label>
                Mobile number
                <input
                  name="phone"
                  type="tel"
                  pattern={mobilePattern}
                  autoComplete="tel"
                  required
                  maxLength={18}
                  placeholder="03XXXXXXXXX"
                  defaultValue={user?.phone}
                />
              </label>
            </div>
            <label>
              Email
              <input
                name="contactEmail"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
                pattern={emailPattern}
                defaultValue={user?.email}
              />
            </label>
            <h2>Delivery method</h2>
            <div className="duo">
              {["Home", "Pickup"].map((d, i) => (
                <label className="option" key={d}>
                  <input
                    type="radio"
                    name="delivery"
                    checked={delivery === d}
                    value={d}
                    onChange={() => ship(d)}
                  />
                  {i ? <MapPin /> : <Truck />}
                  <span>
                    {i ? "Pick up from showroom" : "Insured home delivery"}
                    <em>{i ? "Sarafa Bazaar, Lahore" : "Across Pakistan"} · Free</em>
                  </span>
                </label>
              ))}
            </div>
            {delivery === "Home" && (
              <>
                {saved && <div className="addressChoice">
                  <label className="option"><input type="radio" name="source" value="saved" checked={useSaved} onChange={()=>setSaved(true)}/>
                    <span><strong>Saved address</strong><small>{[saved.address,saved.city,saved.province,saved.postal].filter(Boolean).join(", ")}</small></span>
                  </label>
                  <label className="option"><input type="radio" name="source" value="new" checked={!useSaved} onChange={()=>setSaved(false)}/>Use a new address</label>
                </div>}
                {saved && useSaved && (["address","city","province","postal"] as const).map(key=><input key={key} type="hidden" name={key} value={saved[key]??""}/>)}
                <fieldset className="addressEntry" hidden={!!saved && useSaved} disabled={!!saved && useSaved}><AddressFields/></fieldset>
              </>
            )}
          </div>
          <section className="panel pay">
            <h2>Payment method</h2>
            {[...(cod ? ["COD"] : []), ...accounts.map((a) => a.method)].map((m) => (
              <div key={m} className="payBox">
                <label className="option">
                  <input
                    name="method"
                    type="radio"
                    value={m}
                    checked={m === method}
                    onChange={() => choose(m)}
                  />
                  <CreditCard />
                  <span>
                    {m === "COD" ? "Cash on Delivery" : m}
                    <em>
                      {m === "COD"
                        ? "Pay when you receive your order"
                        : "Transfer and upload your receipt"}
                    </em>
                  </span>
                </label>
                {m === method && chosen && (
                  <div className="payDetails">
                    <input type="hidden" name="receivingVersion" value={chosen.version} />
                    <PaymentDestination account={chosen} />
                    <label className="dropProof">
                      <Upload />
                      Upload payment receipt
                      <input
                        type="file"
                        name="proof"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => {
                          const input = e.currentTarget;
                          input.setCustomValidity(
                            (input.files?.[0]?.size ?? 0) > 2000000 ? "Choose a file up to 2 MB." : "",
                          );
                          input.reportValidity();
                        }}
                      />
                      JPEG, PNG or WebP · up to 2 MB
                    </label>
                    <p>You can also upload your proof from My Orders after placing the order.</p>
                  </div>
                )}
              </div>
            ))}
          </section>
        </div>
        <Summary items={items} total={total} title="Your order">
          <SubmitButton
            disabled={!id || busy || revision === undefined}
            className="button wide"
            waiting="Placing order…"
          >
            Place Order
          </SubmitButton>
          <p className="secure">
            <LockKeyhole size={15} />
            Secure checkout
          </p>
        </Summary>
      </div>
    </>
  );
}
