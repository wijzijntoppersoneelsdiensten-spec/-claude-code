"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function LoginForm() {
  const [email, setEmail] = useState(
    process.env.NEXT_PUBLIC_OWNER_EMAIL ?? "",
  );
  const [status, setStatus] = useState<"rust" | "bezig" | "verstuurd">("rust");
  const [fout, setFout] = useState<string | null>(null);

  async function versturen(e: React.FormEvent) {
    e.preventDefault();
    setStatus("bezig");
    setFout(null);

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });

    if (error) {
      setStatus("rust");
      setFout(
        "Versturen lukte niet: " +
          error.message +
          ". Klopt het e-mailadres? Probeer het anders zo nog eens.",
      );
      return;
    }
    setStatus("verstuurd");
  }

  if (status === "verstuurd") {
    return (
      <div className="mt-8 rounded-xl border border-clay bg-card p-5">
        <p className="font-display font-medium text-olive">Link verstuurd.</p>
        <p className="mt-2 text-sm text-ink/70">
          Kijk in je mail op <span className="font-medium">{email}</span> en tik
          op de link. Open hem op dit apparaat, anders herkent de app je niet.
        </p>
        <button
          type="button"
          onClick={() => setStatus("rust")}
          className="mt-4 min-h-11 text-sm text-rust underline underline-offset-4"
        >
          Ander e-mailadres gebruiken
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={versturen} className="mt-8">
      <label htmlFor="email" className="block text-sm font-medium">
        E-mailadres
      </label>
      <input
        id="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="mt-2 min-h-12 w-full rounded-lg border border-clay bg-card px-4 text-base"
        placeholder="jij@voorbeeld.nl"
      />

      {fout ? <p className="mt-3 text-sm text-rust">{fout}</p> : null}

      <button
        type="submit"
        disabled={status === "bezig"}
        className="mt-5 min-h-12 w-full rounded-lg bg-rust px-4 font-display font-medium text-paper disabled:opacity-60"
      >
        {status === "bezig" ? "Bezig…" : "Stuur me een link"}
      </button>
    </form>
  );
}
