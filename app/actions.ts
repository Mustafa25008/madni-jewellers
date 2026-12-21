"use server";

import { imageError } from "../lib/images";
import { finish } from "../lib/flash";
import { shoppingSession } from "../lib/shopping-session";
import { getCollection } from "../lib/store";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { backendGet } from "../lib/backend";

export async function syncShopping(expected: string, change?: object) {
  const { token, key } = await shoppingSession();
  if (!token || expected !== key) return { status: 401, data: null };
  const result = await backendGet("/api/account/shopping", change ? { change } : undefined, token);
  if (result?.status === 401) (await cookies()).delete("mj-session");
  return { status: result?.status ?? 503, data: result?.ok ? await result.json() : null };
}

export async function catalogBatch(page: number) {
  if (!Number.isSafeInteger(page) || page < 2 || page > 9999) return null;
  const result = await getCollection(page);
  return result.unavailable || result.preview ? null : { items: result.items, more: result.hasNextPage };
}

export async function currentBag(slugs: string[]) {
  if (
    !Array.isArray(slugs) ||
    !slugs.length ||
    slugs.length > 30 ||
    slugs.some((s) => typeof s !== "string" || s.length > 100)
  )
    return null;
  const result = await backendGet("/api/products/bag", { slugs });
  return result?.ok ? await result.json() : null;
}

export async function submitProof(form: FormData) {
  const id = String(form.get("order"));
  if (!/^[a-f0-9]{64}$/.test(id)) redirect("/orders");
  const token = (await cookies()).get("mj-session")?.value;
  if (!token) redirect("/login?next=orders");
  const file = form.get("image");
  const destination = "/orders?receipt=" + id;
  if (
    !(file instanceof File) ||
    imageError(file)
  )
    return finish(destination + "&error=400","uploadFailed");
  const result = await backendGet(
    `/api/account/proofs/${id}`,
    { image: Buffer.from(await file.arrayBuffer()).toString("base64") },
    token,
  );
  if (result?.status === 401) redirect("/login?next=orders");
  return finish(destination + (result?.ok ? "&uploaded=1" : "&error=" + (result?.status ?? 503)), result?.ok?"receipt":"uploadFailed");
}

export async function submitAccount(form: FormData) {
  const action = form.get("action");
  if (action !== "login" && action !== "signup" && action !== "orders" && action !== "inquiries") {
    redirect("/");
  }
  const jar = await cookies();
  const destination = action === "orders" ? "checkout" : action === "inquiries" ? (form.get("kind")==="Support"?"contact":"custom") : action;
  const target=String(form.get("next"));const next=/^(checkout|inquiries|custom(\?product=[a-z0-9-]+)?|contact(\?order=MJ-[A-F0-9]{8})?)$/.test(target)?target:"orders";
  if (action === "signup" && form.get("confirm") !== form.get("password"))
    return finish("/signup?error=match&next=" + next,"signupFailed");
  const proof = form.get("proof");
  form.delete("proof");
  const image=action==="inquiries"&&proof instanceof File&&proof.size?proof:null;
  if(image&&imageError(image))return finish("/custom?error=400","failed");

  const response = await backendGet(
    `/api/account/${action}`,
    {
      ...Object.fromEntries(form),
      image:image?Buffer.from(await image.arrayBuffer()).toString("base64"):undefined,
      slugs: form.getAll("slug"),
      quantities: form.getAll("quantity").map(Number),
      total: Number(form.get("total")),
      cartRevision: form.has("cartRevision") ? Number(form.get("cartRevision")) : undefined,
    },
    jar.get("mj-session")?.value,
  );
  if (response?.status === 401 && action !== "login") redirect(`/login?next=${destination}`);
  if (!response?.ok) {
    const code = response?.status ?? 503;
    const context=new URLSearchParams(); for(const k of ["quote","orderNumber","slug"])if(form.get(k)&&(action==="inquiries"||k==="quote"))context.set(k==="slug"?"product":k==="orderNumber"?"order":k,String(form.get(k)));
    return finish(`/${destination}?${context}&error=${code}&next=${next}`,action==="login"?"authFailed":action==="signup"?"signupFailed":action==="orders"?"checkoutFailed":"failed");
  }
  if (action === "inquiries") return finish("/inquiries","inquiry");
  if (action === "orders") {
    const { id } = await response.json();
    if (proof instanceof File && proof.size) {
      const valid =
        !imageError(proof);
      const sent = valid
        ? await backendGet(
            `/api/account/proofs/${id}`,
            { image: Buffer.from(await proof.arrayBuffer()).toString("base64") },
            jar.get("mj-session")?.value,
          )
        : null;
      if (!sent?.ok) return finish(`/orders?placed=${id}&receipt=${id}&error=${valid ? 503 : 400}`,"proofFailed");
    }
    return finish(`/orders?placed=${id}`,"order");
  }
  const { token } = await response.json();
  jar.set("mj-session", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: action === "login" && !form.has("remember") ? undefined : 86400,
  });
  return finish(`/${next}`,action);
}

export async function logout(form?: FormData) {
  const jar = await cookies();
  await backendGet("/api/account/logout", {}, jar.get("mj-session")?.value);
  jar.delete("mj-session");
  return finish(form?.get("area") === "admin" ? "/admin" : "/","logout");
}

export async function orderRequest(input: {
  id: string;
  previous: string;
  operation: string;
  reason: string;
  requestId?: string;
  kind?: string;
}) {
  const token = (await cookies()).get("mj-session")?.value;
  if (!token) return 401;
  const result = await backendGet("/api/account/orders/request", input, token);
  if (result?.ok || result?.status === 409) {
    revalidatePath("/admin");
    revalidatePath("/orders");
  }
  return result?.status ?? 503;
}

export async function replyInquiry(form:FormData){
 const token=(await cookies()).get("mj-session")?.value;
 if(!token)redirect("/admin");
 const res=await backendGet("/api/account/inquiries/reply",{...Object.fromEntries(form),rate:Number(form.get("rate")),charges:Number(form.get("charges")),extras:Number(form.get("extras"))},token);
 return finish("/admin?tab=inquiries",res?.ok?"reply":"failed");
}
