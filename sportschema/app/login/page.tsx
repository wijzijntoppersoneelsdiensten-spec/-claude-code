import LoginForm from "./login-form";

export const metadata = { title: "Inloggen — Sportschema" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ fout?: string }>;
}) {
  const { fout } = await searchParams;

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5 py-10">
      <h1 className="font-display text-3xl font-semibold tracking-tight">
        Sportschema
      </h1>
      <p className="mt-2 text-ink/70">
        Je logboek voor Push, Pull en Legs. Vul je e-mailadres in, dan krijg je
        een link om in te loggen. Geen wachtwoord nodig.
      </p>

      {fout ? (
        <p className="mt-6 rounded-lg border border-rust/30 bg-rust/5 px-4 py-3 text-sm text-rust">
          {fout === "verlopen"
            ? "Die link werkt niet meer. Vraag hieronder een nieuwe aan en open hem op ditzelfde apparaat."
            : "Inloggen lukte niet. Probeer het hieronder opnieuw."}
        </p>
      ) : null}

      <LoginForm />
    </main>
  );
}
