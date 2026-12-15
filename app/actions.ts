"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { backendGet } from "../lib/backend";

export async function currentBag(slugs: string[]) {
  if (!Array.isArray(slugs) || !slugs.length || slugs.length > 30 ||
      slugs.some(s => typeof s !== "string" || s.length > 100)) return null;
  const result = await backendGet("/api/products/bag", { slugs });
  return result?.ok ? await result.json() : null;
}

export async function submitProof(form:FormData){
  const id=String(form.get("order"));
  if(!/^[a-f0-9]{64}$/.test(id))redirect("/orders");
  const token=(await cookies()).get("mj-session")?.value;
  if(!token)redirect("/login?next=orders");
  const file=form.get("image");
  const destination="/orders?receipt="+id;
  if(!(file instanceof File)||!file.size||file.size>2000000||!["image/jpeg","image/png","image/webp"].includes(file.type))redirect(destination+"&error=400");
  const result=await backendGet(`/api/account/proofs/${id}`,{image:Buffer.from(await file.arrayBuffer()).toString("base64")},token);
  if(result?.status===401)redirect("/login?next=orders");
  redirect(destination+(result?.ok?"&uploaded=1":"&error="+(result?.status??503)));
}

export async function submitAccount(form: FormData) {
  const action = form.get("action");
  if (action !== "login" && action !== "signup" && action !== "orders" && action !== "inquiries") {
    redirect("/");
  }
  const jar = await cookies();
  const destination = action === "orders" ? "checkout" : action === "inquiries" ? "custom" : action;
  const next = form.get("next") === "checkout" ? "checkout" : form.get("next") === "custom" ? "custom" : "orders";
  const response = await backendGet(`/api/account/${action}`, {
    ...Object.fromEntries(form),
    slugs: form.getAll("slug"),
    quantities: form.getAll("quantity").map(Number),
    total: Number(form.get("total")),
  }, jar.get("mj-session")?.value);
  if (response?.status === 401 && action !== "login") redirect(`/login?next=${destination}`);
  if (!response?.ok) {
    const code = response?.status ?? 503;
    redirect(`/${destination}?error=${code}&next=${next}`);
  }
  if (action === "inquiries") redirect("/custom?sent=1");
  if (action === "orders") {
    const { id } = await response.json();
    redirect(`/orders?placed=${id}`);
  }
  const { token } = await response.json();
  jar.set("mj-session", token, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 86400,
  });
  redirect(`/${next}`);
}

export async function logout(form?: FormData) {
  const jar = await cookies();
  await backendGet("/api/account/logout", {}, jar.get("mj-session")?.value);
  jar.delete("mj-session");
  redirect(form?.get("area") === "admin" ? "/admin" : "/");
}

export async function orderRequest(input: {
  id: string; previous: string; operation: string; reason: string; requestId?: string; kind?: string;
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
