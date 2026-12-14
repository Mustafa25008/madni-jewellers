"use server";

import QRCode from "qrcode";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { backendGet } from "../../lib/backend";
import { revalidatePath } from "next/cache";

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
  if (!response?.ok)
    return {
      error:
        response?.status === 429
          ? "Too many attempts. Try again in a minute."
          : form.get("resetKey")?"Check your login details and setup key. Ask the admin for a new key if it expired.":"Check your username or email, password and authenticator code.",
    };
  const data = await response.json();
  if (response.status === 202)
    return { qr: await QRCode.toDataURL(data.uri, { width: 210, margin: 2 }) };
  (await cookies()).set("mj-session", data.token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 3600,
  });
  redirect("/admin");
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

export async function changeProduct(id: string, operation: "activate" | "disable" | "delete" | "settings", revision?: string,
  settings?: { featured: boolean; arrival: boolean; allowCod: boolean }) {
  const token = (await cookies()).get("mj-session")?.value;
  if (!token) return 401;
  const result = await backendGet("/api/account/staff/product-action", { ...settings, id, operation, revision }, token);
  if (result?.ok) revalidatePath("/admin");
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
  if (action === "order" && form.has("override"))
    form.set("status", String(form.get("override")));
  const path = "staff/" + action;
  const tab =
    action === "refund"
        ? "payments"
        : action === "order" && form.get("tab") === "payments"
          ? "payments"
          : action + "s";
  const destination =
    action === "rate"
      ? "/admin?tab=dashboard"
      : `/admin?tab=${tab}&page=${Number(form.get("page")) || 1}` +
        (action === "refund"
          ? "&order=" + encodeURIComponent(String(form.get("id")))
          : "");
  const files = form.getAll("image");
  const images: string[] = [];
  if (files.length > 6) redirect("/admin?tab=products&error=1");
  form.delete("image");
  if (action === "product") {
    for (const image of files) {
      if (typeof image === "string") {
        if (!/^https:\/\/res\.cloudinary\.com\/[\w-]+\/image\/upload\//.test(image))
          redirect("/admin?error=1&tab=products");
        images.push(image);
        continue;
      }
      if (
        !image.size || image.size > 2000000 ||
        !["image/jpeg", "image/png", "image/webp"].includes(image.type)
      ) {
        redirect("/admin?error=1&tab=products");
      }
      const upload = await backendGet(
        "/api/account/staff/image",
        {
          image: Buffer.from(await image.arrayBuffer()).toString("base64"),
        },
        jar.get("mj-session")?.value,
      );
      if (!upload?.ok) redirect("/admin?error=1&tab=products");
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
    redirect(destination + "&error=" + (response?.status ?? 503));
  if (action === "product") revalidatePath("/admin");
  const saved = action !== "product" ? "1" : response.status === 202
    ? "cleanup" : form.get("id") ? "updated" : "created";
  redirect(destination + "&saved=" + saved);
}
