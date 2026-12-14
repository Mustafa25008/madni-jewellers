import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { backendGet } from "../../lib/backend";
import { Panel } from "./panel";
import { PanelLogin } from "./login";

export default async function Admin({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const params = await searchParams;
  const page = /^[1-9]\d{0,3}$/.test(params.page) ? Number(params.page) : 1;
  const token = (await cookies()).get("mj-session")?.value;
  const response = token
    ? await backendGet(`/api/account/staff?page=${page}`, undefined, token)
    : null;
  if (!response?.ok)
    return (
      <PanelLogin
        unavailable={!!token && (!response || response.status >= 500)}
      />
    );
  const data = await response.json();
  if (params.tab === "staff") {
    const team = await backendGet("/api/account/staff/team", undefined, token);
    if (team?.ok) data.team = await team.json();
  }
  if (params.tab === "receiving") {
    const accounts = await backendGet(
      "/api/account/staff/receiving",
      undefined,
      token,
    );
    if (accounts?.ok) data.receiving = await accounts.json();
  }
  return (
    <Panel
      key={JSON.stringify(params)}
      requestId={randomUUID()}
      data={data}
      params={params}
      page={page}
    />
  );
}
