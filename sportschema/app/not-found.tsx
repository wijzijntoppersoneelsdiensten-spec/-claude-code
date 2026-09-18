import Link from "next/link";

export default function NietGevonden() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5">
      <h1 className="font-display text-2xl font-semibold">
        Deze pagina bestaat niet.
      </h1>
      <p className="mt-2 text-ink/70">
        Misschien is de training of oefening verwijderd. Ga terug naar het
        startscherm en kies daar je dag.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex min-h-12 items-center justify-center rounded-lg bg-rust px-4 font-display font-medium text-paper"
      >
        Naar start
      </Link>
    </main>
  );
}
