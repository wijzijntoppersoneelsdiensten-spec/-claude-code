"use client";

import Link from "next/link";

export default function Fout({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5">
      <h1 className="font-display text-2xl font-semibold">Er ging iets mis.</h1>
      <p className="mt-2 text-ink/70">
        {error.message ||
          "De app kon dit scherm niet laden. Vaak helpt het om het opnieuw te proberen."}
      </p>
      <div className="mt-6 flex gap-3">
        <button
          onClick={reset}
          className="min-h-12 flex-1 rounded-lg bg-rust px-4 font-display font-medium text-paper"
        >
          Opnieuw proberen
        </button>
        <Link
          href="/"
          className="flex min-h-12 flex-1 items-center justify-center rounded-lg border border-clay px-4 font-display font-medium"
        >
          Naar start
        </Link>
      </div>
    </main>
  );
}
