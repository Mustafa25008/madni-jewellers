"use server";

import { cookies } from "next/headers";
import { finish } from "../../../lib/flash";
import QRCode from "qrcode";
import { backendGet } from "../../../lib/backend";

type Enrollment = { qr?: string; error?: string };

export async function enroll(previous: Enrollment, form: FormData): Promise<Enrollment> {
  const jar = await cookies();
  const options = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict" as const };
  const start = form.get("stage") === "start";
  const invite = start ? String(form.get("invite")).trim() : jar.get("mj-enroll")?.value;
  const response = await backendGet("/api/account/enroll", {
    invite, stage: start ? "start" : "finish",
    email: form.get("email"), password: form.get("password"), code: form.get("code"),
  });
  if (response?.status === 403) return { error: "This invitation is invalid, expired or already used." };
  if (!response?.ok) {
    const error = response?.status === 400 || response?.status === 401
      ? "Check your email, password and current authenticator code."
      : "Setup is temporarily unavailable. Try again in a minute.";
    return { qr: previous.qr, error };
  }
  const result = await response.json();
  if (start && invite) {
    jar.set("mj-enroll", invite, { ...options, path: "/admin/setup", maxAge: 600 });
    return { qr: await QRCode.toDataURL(result.uri, { width: 240, margin: 3 }) };
  }
  jar.set("mj-enroll", "", { ...options, path: "/admin/setup", maxAge: 0 });
  jar.set("mj-session", result.token, { ...options, path: "/", maxAge: 3600 });
  return finish("/admin","setup");
}
