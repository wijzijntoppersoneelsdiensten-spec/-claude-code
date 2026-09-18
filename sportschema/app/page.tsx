import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { geleden } from "@/lib/format";
import { startTraining } from "./actions";

export default async function StartScherm() {
  const supabase = await createClient();

  const [{ data: dagen }, { data: sessies }] = await Promise.all([
    supabase
      .from("workout_days")
      .select("id, name, sort_order")
      .order("sort_order"),
    supabase
      .from("sessions")
      .select("id, day_id, date, completed_at")
      .order("date", { ascending: false }),
  ]);

  const perDag = new Map(
    (dagen ?? []).map((d) => [
      d.id,
      {
        laatste: (sessies ?? []).find(
          (s) => s.day_id === d.id && s.completed_at !== null,
        ),
        open: (sessies ?? []).find(
          (s) => s.day_id === d.id && s.completed_at === null,
        ),
      },
    ]),
  );

  return (
    <main className="mx-auto max-w-md px-5 py-8">
      <header className="flex items-baseline justify-between">
        <h1 className="font-display text-3xl font-semibold tracking-tight">
          Sportschema
        </h1>
        <form action="/auth/signout" method="post">
          <button className="min-h-11 text-sm text-ink/50 underline underline-offset-4">
            Uitloggen
          </button>
        </form>
      </header>

      {(dagen ?? []).length === 0 ? (
        <div className="mt-8 rounded-xl border border-clay bg-card p-5">
          <p className="font-display font-medium">Nog geen schema.</p>
          <p className="mt-2 text-sm text-ink/70">
            Maak je trainingsdagen aan en zet er oefeningen in. Daarna staan ze
            hier als knop.
          </p>
          <Link
            href="/schema"
            className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-rust px-4 font-display font-medium text-paper"
          >
            Schema instellen
          </Link>
        </div>
      ) : (
        <div className="mt-8 space-y-3">
          {(dagen ?? []).map((dag) => {
            const info = perDag.get(dag.id);
            return (
              <form key={dag.id} action={startTraining}>
                <input type="hidden" name="day_id" value={dag.id} />
                <button
                  type="submit"
                  className="flex w-full min-h-20 items-center justify-between rounded-xl border border-clay bg-card px-5 py-4 text-left"
                >
                  <span>
                    <span className="block font-display text-2xl font-semibold">
                      {dag.name}
                    </span>
                    <span className="mt-1 block text-sm text-ink/60">
                      {info?.open
                        ? "Training staat nog open"
                        : info?.laatste
                          ? `Laatst: ${geleden(info.laatste.date)}`
                          : "Nog niet gedaan"}
                    </span>
                  </span>
                  <span
                    aria-hidden
                    className={`text-2xl ${info?.open ? "text-ember" : "text-rust"}`}
                  >
                    →
                  </span>
                </button>
              </form>
            );
          })}
        </div>
      )}

      <nav className="mt-10 flex gap-6 border-t border-clay pt-5 text-sm">
        <Link href="/overzicht" className="min-h-11 py-3 text-rust">
          Weekoverzicht
        </Link>
        <Link href="/schema" className="min-h-11 py-3 text-rust">
          Schema beheren
        </Link>
      </nav>
    </main>
  );
}
