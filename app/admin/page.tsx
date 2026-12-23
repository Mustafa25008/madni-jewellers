import { randomUUID } from "node:crypto";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { backendGet } from "../../lib/backend";
import { Panel } from "./panel";
import { PanelLogin } from "./login";
import Loading from "./loading";

const tabs = ["dashboard","products","categories","orders","payments","customers","inquiries","staff","receiving","profile"];
type Params = Record<string, string>;

export default async function Admin({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  return <Suspense key={JSON.stringify(params)} fallback={<Loading />}>
    <AdminContent params={params} />
  </Suspense>;
}

async function AdminContent({ params }: { params: Params }) {
  const token = (await cookies()).get("mj-session")?.value;
  if (!token) return <PanelLogin unavailable={false} />;
  const page = /^[1-9]\d{0,3}$/.test(params.page) ? Number(params.page) : 1;
  const tab = tabs.includes(params.tab) ? params.tab : "dashboard";
  const editor = tab === "products" && (params.add === "1" || params.edit);
  const detail = (tab === "orders" || tab === "payments") && params.order;
  const section = editor ? "editor" : detail ? "order" : tab;
  const id = editor ? params.edit : detail;
  const query = new URLSearchParams({ page: String(page) });
  if (id) query.set("id", id);
  const [response, extra] = await Promise.all([
    backendGet(`/api/account/staff/pages/${section}?${query}`, undefined, token),
    tab === "staff" || tab === "receiving"
      ? backendGet(tab === "staff" ? "/api/account/staff/team" : "/api/account/staff/receiving", undefined, token)
      : undefined,
  ]);
  if (tab !== "dashboard" && (response?.status === 403 || extra?.status === 403)) redirect("/admin");
  if (response?.status === 401 || response?.status === 403) return <PanelLogin unavailable={false} />;
  if (response?.status === 404 || response?.status === 400) notFound();
  if (!response?.ok || (extra !== undefined && !extra?.ok)) throw Error("Admin data unavailable");
  const data = await response.json();
  if(detail&&params.order.startsWith("MJ-")&&data.orders[0])params={...params,order:data.orders[0]._id};
  if (extra) data[tab === "staff" ? "team" : "receiving"] = await extra.json();
  return <Panel key={detail ? randomUUID() : JSON.stringify(params)} requestId={randomUUID()} data={data} params={params} page={page} />;
}
