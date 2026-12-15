import { OrderRequests, type OrderRequest } from "../../../components/order-requests";
import { randomUUID } from "node:crypto";
import { SubmitButton } from "../../../components/submission";
import {PasswordInput} from "../../../components/password-input";
import {emailPattern,namePattern} from "../../../lib/validation";
import { cookies } from "next/headers";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { backendGet } from "../../../lib/backend";
import { submitAccount, logout, submitProof } from "../../actions";
import { CheckoutFields, OrderConfirmation } from "../../../components/checkout-fields";
import {PaymentDestination,type ReceivingAccount} from "../../../components/receiving";

type Order = {
  orderNumber: string;
  request?: OrderRequest;
  _id: string;
  total: number;
  status: string;
  paid: boolean;
  refunded?:number;
  receivingVersion?:string;
  method?:string; proofAt?:string; rejected?:boolean; tracking?:string;
  items: { name: string; price: number; slug: string; quantity?: number }[];
};

const titles = {
  signup: "Create your account", login: "Welcome back",
  checkout: "Checkout", custom: "Request a custom design", orders: "My orders",
};

export default async function AccountPage({ params, searchParams }: {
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

  const paymentResponse=section==="checkout"||section==="orders"?await backendGet("/api/account/receiving",undefined,token):null;
  if(paymentResponse?.status===401)redirect("/login?next="+section);
  const accounts:ReceivingAccount[]=paymentResponse?.ok?await paymentResponse.json():[];
  if (section === "orders") {
    const response = await backendGet("/api/account/orders", undefined, token);
    if (response?.status === 401) redirect("/login");
    const orders: Order[] | null = response?.ok ? await response.json() : null;
    const placed = orders?.find(order => order._id === query.placed);
    return <section className="container section">
      <div className="row"><h1>{title}</h1><form action={logout}><SubmitButton waiting="Signing out…">Sign out</SubmitButton></form></div>
      {placed && <OrderConfirmation slugs={placed.items.map(item => item.slug)} />}
      {!orders && <p>Orders are temporarily unavailable.</p>}
      {orders?.length === 0 && <p>You have no orders yet.</p>}
      {orders?.map(order => <details className="panel" key={order._id} open={order._id===query.placed||order._id===query.receipt}>
        <summary>Order {order.orderNumber} · {order.status} · Rs. {order.total.toLocaleString("en-US")}</summary>
        <p>{order.method||"COD"} · {order.paid?"Received":order.status==="Cancelled"?"Cancelled":order.rejected?"Proof rejected — upload a new receipt":order.proofAt?"Awaiting verification":order.method&&order.method!=="COD"?"Awaiting proof":"Pay on delivery"}</p>
        {order.tracking&&<p>Courier tracking number · {order.tracking}</p>}
        {!!order.refunded&&<p>{order.refunded===order.total?"Full":"Partial"} refund · Rs. {order.refunded.toLocaleString("en-US")}</p>}
        {order.method&&order.method!=="COD"&&!order.paid&&order.status!=="Cancelled"&&(!order.proofAt||order.rejected)&&(()=>{
          const account=accounts.find(a=>a.method===order.method);
          return account&&account.version===order.receivingVersion?<PaymentDestination account={account}/>:<p role="alert">Payment details have changed or are unavailable. Please contact the shop before sending money. If you already paid, upload your receipt below.</p>
        })()}
        {order._id===query.receipt&&query.error&&<p role="alert">{query.error==="400"?"Choose a JPEG, PNG or WebP up to 2 MB.":"Receipt could not be saved. Check the current order status and try again."}</p>}
        {order.proofAt&&<a className="button" target="_blank" rel="noreferrer" href={"/api/proofs/"+order._id}>View payment proof</a>}
        {order.method&&order.method!=="COD"&&!order.paid&&order.status!=="Cancelled"&&(!order.proofAt||order.rejected)&&
        <form action={submitProof} className="receipt-form">
          <input type="hidden" name="order" value={order._id}/>
          <label>Payment proof · JPEG, PNG or WebP up to 2 MB<input required type="file" name="image" accept="image/jpeg,image/png,image/webp"/></label>
          <p>Keep the amount, date and transaction reference visible. Hide unrelated account information.</p>
          <SubmitButton className="button" waiting="Uploading…">Upload payment proof</SubmitButton>
        </form>}
        <OrderRequests order={order} />
        {order.items.map((item,index) => <p key={index}>{item.name} × {item.quantity ?? 1} · Rs. {(item.price * (item.quantity ?? 1)).toLocaleString("en-US")}</p>)}
      </details>)}
    </section>;
  }

  return <form action={submitAccount} className="panel">
    <h1>{title}</h1>
    {query.error && query.error!=="412" && <p role="alert">{query.error === "401" ? "Check your email and password." :
      query.error === "409" ? (signup ? "Try signing in with this email." : "Please check availability and prices in the shop.") :
      query.error === "400" ? "Please check the details entered." : "Service temporarily unavailable. Please try again."}</p>}
    <input type="hidden" name="action" value={section === "checkout" ? "orders" : section === "custom" ? "inquiries" : section} />
    <input type="hidden" name="next" value={next} />
    {(signup || login) && <>
      {signup && <label>Full name<input required name="name" pattern={namePattern} minLength={2} autoComplete="name" maxLength={100} /></label>}
      <label>Email address<input required name="email" pattern={emailPattern} type="email" autoComplete="email" maxLength={254} /></label>
      <label>Password<PasswordInput required name="password" minLength={8} maxLength={128} autoComplete={signup ? "new-password" : "current-password"} /></label>
      <span>Use at least 8 characters.</span>
      <SubmitButton className="button" waiting={signup ? "Creating account…" : "Signing in…"}>{signup ? "Sign up" : "Login"}</SubmitButton>
      <Link href={`/${signup ? "login" : "signup"}?next=${next}`}>{signup ? "Already registered? Login" : "Create an account"}</Link>
    </>}
    {section === "custom" && (query.sent ? <p>Your design request was submitted.</p> : <>
      <label>Describe the piece you have in mind<textarea name="message" required rows={6} maxLength={2000} /></label>
      <input type="hidden" name="requestId" value={randomUUID()} />
      <SubmitButton className="button" waiting="Sending…">Send request</SubmitButton>
    </>)}
    {section === "checkout" && <>
      {query.error==="412"&&<p role="alert">Payment details changed. Review the current account before placing your order.</p>}
      {!paymentResponse?.ok&&<p>Transfer options are temporarily unavailable.</p>}
      <CheckoutFields accounts={accounts}/></>}
  </form>;
}



