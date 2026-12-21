import { ProofInput } from "../../../components/proof-input";
import { randomUUID } from "node:crypto";
import { SubmitButton } from "../../../components/submission";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { backendGet } from "../../../lib/backend";
import { shopper } from "../../../lib/shopper";
import { submitAccount, submitProof } from "../../actions";
import { CheckoutFields } from "../../../components/checkout-fields";
import { PaymentDestination, type ReceivingAccount } from "../../../components/receiving";
import { Orders, OrderView, type StoreOrder } from "../../../components/orders";
import { AuthPage } from "../../../components/auth-page";

const titles = {
  signup: "Create your account",
  login: "Welcome back",
  checkout: "Checkout",
  custom: "Request a custom design",
  orders: "My orders",
};

export default async function AccountPage({
  params,
  searchParams,
}: {
  params: Promise<{ section: string }>;
  searchParams: Promise<Record<string, string>>;
}) {
  const { section } = await params;
  if (!Object.hasOwn(titles, section)) notFound();
  const title = titles[section as keyof typeof titles];
  const query = await searchParams;
  const signup = section === "signup";
  const login = section === "login";
  const next = ["checkout", "custom"].includes(query.next) ? query.next : "orders";
  const token = (await cookies()).get("mj-session")?.value;
  if (!token && !signup && !login) redirect(`/login?next=${section}`);

  if (signup || login) return <AuthPage signup={signup} next={next} error={query.error} />;
  const user = await shopper();
  if (section === "orders") {
    if (query.view && query.view !== "profile") redirect("/orders");
    if(query.view==="profile" && user) return <Orders orders={[]} user={user} view="profile"/>;
    const result = await backendGet("/api/account/orders", undefined, token);
    if (result?.status === 401) redirect("/login");
    if (!result?.ok) return <p className="container section">Orders are temporarily unavailable.</p>;
    const orders: StoreOrder[] = await result.json();
    const order = orders.find(
      (o) => o._id === query.placed || o._id === query.receipt || o.orderNumber === query.order,
    );
    if (!order) return <Orders orders={orders} user={user} filter={query.filter} view={query.view} />;
    const response =
      order.method !== "COD" && !order.paid
        ? await backendGet("/api/account/receiving", undefined, token)
        : null;
    const accounts: ReceivingAccount[] = response?.ok ? await response.json() : [];
    return (
      <OrderView user={user} o={order} placed={order._id === query.placed}>
        <div className="proofArea">
          {order.method &&
            order.method !== "COD" &&
            !order.paid &&
            order.status !== "Cancelled" &&
            (!order.proofAt || order.rejected) &&
            (() => {
              const account = accounts.find((a) => a.method === order.method);
              return account && account.version === order.receivingVersion ? (
                <PaymentDestination account={account} />
              ) : (
                <p role="alert">
                  Payment details have changed or are unavailable. Please contact the shop before sending
                  money. If you already paid, upload your receipt below.
                </p>
              );
            })()}
          {order._id === query.receipt && query.error && (
            <p role="alert">
              {query.error === "400"
                ? "Choose a JPEG, PNG or WebP up to 10 MB."
                : "Receipt could not be saved. Check the current order status and try again."}
            </p>
          )}
          {order.proofAt && (
            <a className="button" target="_blank" rel="noreferrer" href={"/api/proofs/" + order._id}>
              {order.rejected ? "View rejected receipt" : "View payment proof"}
            </a>
          )}
          {order.method &&
            order.method !== "COD" &&
            !order.paid &&
            order.status !== "Cancelled" &&
            (!order.proofAt || order.rejected) && (
              <form id="replace-proof" action={submitProof} className="receipt-form">
                <input type="hidden" name="order" value={order._id} />
                {order.rejected && <h2>Replace payment proof</h2>}
                <label>
                  Payment proof · JPEG, PNG or WebP up to 10 MB
                  <ProofInput name="image" />
                </label>
                <p>
                  Keep the amount, date and transaction reference visible. Hide unrelated account
                  information.
                </p>
                <SubmitButton className="button" waiting="Uploading…">
                  {order.rejected ? "Submit for review" : "Upload payment proof"}
                </SubmitButton>
              </form>
            )}
        </div>
      </OrderView>
    );
  }
  const paymentResponse =
    section === "checkout" ? await backendGet("/api/account/receiving", undefined, token) : null;
  if (paymentResponse?.status === 401) redirect("/login?next=checkout");
  const accounts: ReceivingAccount[] = paymentResponse?.ok ? await paymentResponse.json() : [];
  return (
    <form
      action={submitAccount}
      className={section === "checkout" ? "container storePage checkoutForm" : "panel inquiryForm"}
    >
      {section === "custom" && <h1>{query.order ? "Contact support" : title}</h1>}
      {query.error && (
        <p role="alert">
          {query.error === "412"
            ? "Payment details changed. Review the current account."
            : query.error === "409"
              ? "Please check availability and prices."
              : query.error === "400"
                ? "Please check your details."
                : "Service unavailable. Please retry."}
        </p>
      )}
      <input type="hidden" name="action" value={section === "checkout" ? "orders" : "inquiries"} />
      {section === "checkout" ? (
        <CheckoutFields user={user} accounts={accounts} />
      ) : query.sent ? (
        <p>Your request was submitted.</p>
      ) : (
        <>
          <label>
            {query.order ? "How can we help?" : "Describe the piece you have in mind"}
            <textarea
              name="message"
              required
              rows={6}
              minLength={5}
              maxLength={2000}
              defaultValue={/^MJ-[0-9A-F]{8}$/.test(query.order) ? "Order " + query.order + " · " : ""}
            />
          </label>
          <input type="hidden" name="requestId" value={randomUUID()} />
          <SubmitButton className="button" waiting="Sending…">
            Send request
          </SubmitButton>
        </>
      )}
    </form>
  );
}
