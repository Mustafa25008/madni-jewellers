import {Chat} from "../../../components/chat";
import {InquiryPage,replies} from "../../../components/inquiries";
import { ProofInput } from "../../../components/proof-input";

import { SubmitButton } from "../../../components/submission";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { backendGet } from "../../../lib/backend";
import { shopper } from "../../../lib/shopper";
import { submitAccount, submitProof } from "../../actions";
import { CheckoutFields } from "../../../components/checkout-fields";
import { PaymentDestination, type ReceivingAccount } from "../../../components/receiving";
import { Orders, OrderView, ProofNotice, type StoreOrder } from "../../../components/orders";
import { AuthPage } from "../../../components/auth-page";

const titles = {
  signup: "Create your account",
  login: "Welcome back",
  checkout: "Checkout",
  contact: "Contact us",
  custom: "Request a custom design",
  orders: "My orders",
  inquiries:"My Inquiries",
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
  const next=/^(checkout|inquiries(\?order=MJ-[A-F0-9]{8})?|custom(\?product=[a-z0-9-]+)?|contact(\?order=MJ-[A-F0-9]{8})?)$/.test(query.next)?query.next:"orders";
  const token = (await cookies()).get("mj-session")?.value;
  const chatPath=/^MJ-[A-F0-9]{8}$/.test(query.order)?"inquiries?order="+query.order:"inquiries";
  if(section==="contact"||section==="custom"&&(query.contact||query.order))redirect("/"+chatPath);
  if(!token&&section==="inquiries")redirect("/login?next="+encodeURIComponent(chatPath));
  if(!token&&section==="custom"&&query.product&&/^[a-z0-9-]+$/.test(query.product))redirect("/login?next="+encodeURIComponent("custom?product="+query.product));
  if (!token && !signup && !login) redirect(`/login?next=${section}`);

  if (signup || login) return <AuthPage signup={signup} next={next} error={query.error} />;
  if(section==="inquiries")return <section className="container storePage chatPage"><h1>My Inquiries</h1><Chat key={chatPath} order={chatPath.includes("?")?query.order:undefined}/></section>;
  if(section==="custom")return <InquiryPage query={query}/>;
  const user = await shopper();
  if (section === "orders") {
    if (query.view && query.view !== "profile") redirect("/orders");
    if(query.view==="profile" && user) return <Orders orders={[]} user={user} view="profile"/>;
    const result=await backendGet("/api/account/orders",undefined,token);
    if (result?.status === 401) redirect("/login");
    if (!result?.ok) return <p className="container section">Orders are temporarily unavailable.</p>;
    const orders: StoreOrder[] = await result.json();
    const order = orders.find(
      (o) => o._id === query.accepted || o._id === query.placed || o._id === query.receipt || o.orderNumber === query.order,
    );
    if (!order) return <Orders orders={orders} user={user} filter={query.filter} view={query.view} />;
    const response =
      order.method !== "COD" && !order.paid
        ? await backendGet("/api/account/receiving", undefined, token)
        : null;
    const accounts: ReceivingAccount[] = response?.ok ? await response.json() : [];
    return (
      <OrderView user={user} o={order} placed={order._id === query.placed}>
        <div id="replace-proof" className={order.rejected ? "proofArea panel replacement" : "proofArea"}>
          <ProofNotice order={order}/>
          {order.method &&
            order.method !== "COD" &&
            !order.paid &&
            order.status !== "Cancelled" &&
            !order.proofAt &&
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
          {order.proofAt && !order.rejected && (
            <a className="button" target="_blank" rel="noreferrer" href={"/api/proofs/" + order._id}>
              View payment proof
            </a>
          )}
          {order.method &&
            order.method !== "COD" &&
            !order.paid &&
            order.status !== "Cancelled" &&
            (!order.proofAt || order.rejected) && (
              <form action={submitProof} className="receipt-form">
                <input type="hidden" name="order" value={order._id} />
                {order.rejected && <h2>Upload a new receipt</h2>}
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
  const offer=query.quote?(await replies(token))?.find(q=>q._id===query.quote&&q.total):undefined;
  if(query.quote&&(!offer||query.version&&query.version!==offer.sentAt))redirect("/inquiries");
  const paymentResponse =
    section === "checkout" ? await backendGet("/api/account/receiving", undefined, token) : null;
  if (paymentResponse?.status === 401) redirect("/login?next=checkout");
  const accounts: ReceivingAccount[] = paymentResponse?.ok ? await paymentResponse.json() : [];
  return (
    <form
      action={submitAccount}
      className={section === "checkout" ? "container storePage checkoutForm" : "panel inquiryForm"}
    >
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
      {offer&&<input type="hidden" name="version" value={offer.sentAt}/>}
      <CheckoutFields user={user} accounts={accounts} quote={offer?[{name:offer.name!,slug:"custom-"+offer._id,price:offer.total,quantity:1,imageUrl:offer.imageUrl||(offer.hasImage?"/api/inquiries/"+offer._id:undefined),material:offer.purity+" Gold · "+offer.weight+" g"}]:undefined}/>
    </form>
  );
}
