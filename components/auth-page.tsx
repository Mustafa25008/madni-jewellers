import Link from "next/link";
import { PasswordInput } from "./password-input";
import { SubmitButton } from "./submission";
import { submitAccount } from "../app/actions";
import { emailPattern, mobilePattern, namePattern } from "../lib/validation";
import { Logo, Icon } from "./site";

export function AuthPage({ signup, next, error }: { signup: boolean; next: string; error?: string }) {
  return (
    <div className="storeAuth">
      <section>
        <Logo />
        <div className="authGem">
          <Icon name="Gem4" />
        </div>
        <div>
          <h2>{signup ? "Join Madni Jeweller" : "Welcome back to Madni Jeweller"}</h2>
          <p>
            {signup
              ? "Create a free account to order jewellery, track deliveries and manage your details."
              : "Log in to track orders, save your favourites and check out faster."}
          </p>
        </div>
      </section>
      <form action={submitAccount}>
        <Link href="/catalog">‹　Back to shop</Link>
        <div>
          <h1>{signup ? "Create account" : "Log in"}</h1>
          <p>
            {signup
              ? "It only takes a minute. Browsing never needs an account."
              : "Enter your details to access your account."}
          </p>
        </div>
        <input type="hidden" name="action" value={signup ? "signup" : "login"} />
        <input type="hidden" name="next" value={next} />
        {error && (
          <p role="alert">
            {error === "401"
              ? "Check your email and password."
              : error === "409"
                ? "Try logging in with this email."
                : error === "match"
                  ? "Passwords do not match."
                  : error === "400"
                    ? "Please check your details."
                    : "Service temporarily unavailable. Please try again."}
          </p>
        )}
        {signup && (
          <label>
            Full name
            <input
              name="name"
              autoComplete="name"
              pattern={namePattern}
              required
              minLength={2}
              maxLength={100}
              placeholder="Your full name"
            />
          </label>
        )}
        <label>
          Email address
          <input
            name="email"
            type="email"
            autoComplete="email"
            pattern={emailPattern}
            required
            maxLength={254}
            placeholder="you@example.com"
          />
        </label>
        {signup && (
          <label>
            Mobile number
            <input
              name="phone"
              type="tel"
              autoComplete="tel"
              pattern={mobilePattern}
              required
              maxLength={18}
              placeholder="+92 300 1234567"
            />
          </label>
        )}
        <div className={signup ? "duo" : ""}>
          <label>
            Password
            <PasswordInput
              name="password"
              required
              minLength={8}
              maxLength={128}
              autoComplete={signup ? "new-password" : "current-password"}
              placeholder={signup ? "Min. 8 characters" : "Enter your password"}
            />
          </label>
          {signup && (
            <label>
              Confirm password
              <PasswordInput
                name="confirm"
                required
                minLength={8}
                maxLength={128}
                autoComplete="new-password"
                placeholder="Repeat password"
              />
            </label>
          )}
        </div>
        {!signup && (
          <label className="remember">
            <input type="checkbox" name="remember" />
            Remember me
          </label>
        )}
        <SubmitButton waiting={signup ? "Creating account…" : "Signing in…"} className="button">
          {signup ? "Create Account" : "Log In"}
        </SubmitButton>
        <div className="authEnd">
          {signup ? "Already have an account?" : "New to Madni Jeweller?"}{" "}
          <Link href={"/" + (signup ? "login" : "signup") + "?next=" + next}>
            {signup ? "Log in" : "Create an account"}
          </Link>
        </div>
      </form>
    </div>
  );
}
