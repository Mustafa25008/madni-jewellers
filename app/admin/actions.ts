"use server";

import { imageError } from "../../lib/images";
import { finish } from "../../lib/flash";
import QRCode from "qrcode";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { backendGet } from "../../lib/backend";
import { revalidatePath, updateTag } from "next/cache";

export async function changeTeam(
  form: FormData,
): Promise<{ status: number; resetKey?: string }> {
  const token = (await cookies()).get("mj-session")?.value;
  if (!token) return { status: 401 };
  const response = await backendGet(
    "/api/account/staff/team",
    Object.fromEntries(form),
    token,
  );
  if (!response?.ok) return { status: response?.status ?? 503 };
  const resetKey = form.get("operation")==="resetMfa"
    ? (await response.json()).resetKey
    : undefined;
  revalidatePath("/admin");
  return { status: response.status, resetKey };
}

export async function panelLogin(form: FormData) {
  const response = await backendGet("/api/account/staff-login", {
    email: form.get("email"),
    password: form.get("password"),
    code: form.get("code"),
    resetKey:form.get("resetKey"),
  });
  if (!response || response.status >= 500)
    return { error: "Couldn’t reach the server. Please try again." };
  if (response.status === 429)
    return { error: "Too many attempts. Try again in a minute." };
  if (!response.ok)
    return { error: form.get("code")
      ? "Invalid or expired code. Enter the latest code from your app."
      : form.get("resetKey")
        ? "Invalid or expired setup key. Ask your admin for a new one."
        : "Incorrect username, email or password. Please try again." };
  const data = await response.json();
  if (response.status === 202) {
    if (data.step === "verify" || data.step === "reset")
      return { step: data.step as "verify" | "reset" };
    if (data.uri) return { step: "setup" as const, qr: await QRCode.toDataURL(data.uri, { width: 208, margin: 3 }) };
    return { error: "Unable to start verification. Try again." };
  }
  if (!/^[a-f0-9]{64}$/.test(data.token ?? "")) return { error: "Sign-in failed. Please try again." };
  (await cookies()).set("mj-session", data.token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 3600,
  });
  return finish("/admin","login");
}

export async function saveReceiving(form: FormData) {
  const token = (await cookies()).get("mj-session")?.value;
  if (!token) return 401;
  const result = await backendGet(
    "/api/account/staff/receiving",
    Object.fromEntries(form),
    token,
  );
  if (result?.ok) revalidatePath("/admin");
  return result?.status ?? 503;
}

export async function notifications(): Promise<{ pending: number; unpaid: number; inquiries: number } | null> {
  const token = (await cookies()).get("mj-session")?.value;
  if (!token) return null;
  const response = await backendGet("/api/account/staff/notifications", undefined, token);
  return response?.ok ? response.json() : null;
}

export async function changeOrderStatus(id: string, previous: string, status: string) {
  const token = (await cookies()).get("mj-session")?.value;
  if (!token) return 401;
  const result = await backendGet("/api/account/staff/order-status", { id, previous, status }, token);
  if (result?.ok || result?.status === 409) revalidatePath("/admin");
  return result?.status ?? 503;
}

export async function changeProduct(id: string, operation: "activate" | "disable" | "delete" | "settings", revision?: string,
  settings?: { featured: boolean; arrival: boolean; allowCod: boolean }) {
  const token = (await cookies()).get("mj-session")?.value;
  if (!token) return 401;
  const result = await backendGet("/api/account/staff/product-action", { ...settings, id, operation, revision }, token);
  if (result?.ok) updateTag("catalog");
  return result?.status ?? 503;
}

export async function staffAction(form: FormData) {
  const jar = await cookies();
  const action = form.get("action");
  if (
    action !== "order" &&
    action !== "refund" &&
    action !== "product" &&
    action !== "rate"
  )
    redirect("/admin");
  const path = "staff/" + action;
  const tab =
    action === "refund"
        ? form.get("tab") === "orders" ? "orders" : "payments"
        : action === "order" && form.get("tab") === "payments"
          ? "payments"
          : action + "s";
  const destination =
    action === "rate"
      ? "/admin?tab=dashboard"
      : `/admin?tab=${tab}&page=${Number(form.get("page")) || 1}` +
        (action === "refund" || action === "order"
          ? "&order=" + encodeURIComponent(String(form.get("id")))
          : "");
  const files = form.getAll("image");
  const images: string[] = [];
  if (files.length > 6) return finish("/admin?tab=products&error=1","failed");
  form.delete("image");
  if (action === "product") {
    for (const image of files) {
      if (typeof image === "string") {
        if (!/^https:\/\/res\.cloudinary\.com\/[\w-]+\/image\/upload\//.test(image))
          return finish("/admin?error=1&tab=products","failed");
        images.push(image);
        continue;
      }
      if (
        imageError(image)
      ) {
        return finish("/admin?error=1&tab=products","failed");
      }
      const upload = await backendGet(
        "/api/account/staff/image",
        {
          image: Buffer.from(await image.arrayBuffer()).toString("base64"),
        },
        jar.get("mj-session")?.value,
      );
      if (!upload?.ok) return finish("/admin?error=1&tab=products","photoFailed");
      const { url } = await upload.json();
      images.push(url);
    }
    form.set("imageUrl", images[0] ?? "");
  }
  const response = await backendGet(
    `/api/account/${path}`,
    {
      ...Object.fromEntries(form),
      images,
      price: Number(form.get("price")),
    },
    jar.get("mj-session")?.value,
  );
  if (!response?.ok)
    return finish(destination + "&error=" + (response?.status ?? 503),"failed");
  if (action === "product" || action === "rate") updateTag("catalog");
  const saved = action !== "product" ? "1" : response.status === 202
    ? "cleanup" : form.get("id") ? "updated" : "created";
  return finish(destination + "&saved=" + saved, saved!=="1"?saved:action==="rate"?"rate":action==="refund"?"refund":"orderUpdate");
}

export async function saveCategory(form:FormData){
  const token=(await cookies()).get("mj-session")?.value;
  if(!token)return "Sign in again.";
  const file=form.get("image");
  let image:string|undefined;
  if(file instanceof File && file.size){
    const error=imageError(file);
    if(error)return error;
    image=Buffer.from(await file.arrayBuffer()).toString("base64");
  }
  const response=await backendGet("/api/account/staff/categories",{
    operation:form.get("operation"),name:form.get("name"),id:form.get("id"),
    revision:Number(form.get("revision")),image
  },token);
  if(response?.status===409)return (await response.json()).error as string;
  if(!response?.ok)return response?.status===400?"Check the category name and image.":"Could not save the category. Please try again.";
  updateTag("catalog");
  revalidatePath("/","layout");
  return "";
}
