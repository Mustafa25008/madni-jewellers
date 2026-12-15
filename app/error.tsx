"use client";

export default function PageError({ retry, reset }: { retry?: () => void; reset?: () => void }) {
  return <main className="container section" role="alert">
    <h2>Couldn’t load this page</h2>
    <p>Please try again in a moment.</p>
    <button className="button" onClick={() => (retry ?? reset)?.()}>Try again</button>
  </main>;
}
