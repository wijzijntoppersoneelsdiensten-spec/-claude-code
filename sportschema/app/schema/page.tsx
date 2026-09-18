import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import SchemaRij from "./schema-rij";
import OefeningInstellingen from "./oefening-instellingen";
import { voegToeAanDag, maakOefening, haalVanDag, verplaats, maakDag } from "./actions";
import type { Exercise, OefeningInSchema } from "@/lib/types";

export const metadata = { title: "Schema — Sportschema" };

export default async function SchemaPagina() {
  const supabase = await createClient();

  const [{ data: dagen }, { data: oefeningen }, { data: regels }] =
    await Promise.all([
      supabase.from("workout_days").select("id, name, sort_order").order("sort_order"),
      supabase
        .from("exercises")
        .select("id, name, uses_weight, weight_step")
        .order("name"),
      supabase
        .from("day_exercises")
        .select(
          "id, day_id, exercise_id, sort_order, target_sets, rep_min, rep_max, exercise:exercises(id, name, uses_weight, weight_step)",
        )
        .order("sort_order"),
    ]);

  const alleRegels = (regels ?? []) as unknown as OefeningInSchema[];
  const alleOefeningen = (oefeningen ?? []) as Exercise[];

  return (
    <main className="mx-auto max-w-md px-5 py-8">
      <Link href="/" className="inline-flex min-h-11 items-center text-sm text-rust">
        ← Start
      </Link>
      <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">
        Schema
      </h1>
      <p className="mt-2 text-sm text-ink/60">
        Pas hier je dagen en oefeningen aan. Wijzigingen worden meteen bewaard.
        Haal je een oefening van een dag af, dan blijft de geschiedenis staan.
      </p>

      {(dagen ?? []).map((dag) => {
        const vanDag = alleRegels.filter((r) => r.day_id === dag.id);
        const nietOpDag = alleOefeningen.filter(
          (o) => !vanDag.some((r) => r.exercise_id === o.id),
        );

        return (
          <section key={dag.id} className="mt-8">
            <h2 className="font-display text-xl font-semibold">{dag.name}</h2>

            <ul className="mt-3 rounded-xl border border-clay bg-card">
              {vanDag.length === 0 ? (
                <li className="px-4 py-5 text-sm text-ink/60">
                  Nog geen oefeningen op deze dag. Kies er hieronder een.
                </li>
              ) : (
                vanDag.map((regel, i) => (
                  <SchemaRij
                    key={regel.id}
                    regel={regel}
                    knoppen={
                      <>
                        <form action={verplaats}>
                          <input type="hidden" name="day_exercise_id" value={regel.id} />
                          <input type="hidden" name="richting" value="omhoog" />
                          <button
                            className="size-11 rounded-lg text-lg text-ink/60 disabled:opacity-25"
                            disabled={i === 0}
                            aria-label={`${regel.exercise.name} omhoog`}
                          >
                            ↑
                          </button>
                        </form>
                        <form action={verplaats}>
                          <input type="hidden" name="day_exercise_id" value={regel.id} />
                          <input type="hidden" name="richting" value="omlaag" />
                          <button
                            className="size-11 rounded-lg text-lg text-ink/60 disabled:opacity-25"
                            disabled={i === vanDag.length - 1}
                            aria-label={`${regel.exercise.name} omlaag`}
                          >
                            ↓
                          </button>
                        </form>
                        <form action={haalVanDag}>
                          <input type="hidden" name="day_exercise_id" value={regel.id} />
                          <button
                            className="size-11 rounded-lg text-lg text-rust"
                            aria-label={`${regel.exercise.name} van ${dag.name} halen`}
                          >
                            ✕
                          </button>
                        </form>
                      </>
                    }
                  />
                ))
              )}
            </ul>

            <form action={voegToeAanDag} className="mt-3 flex gap-2">
              <input type="hidden" name="day_id" value={dag.id} />
              <select
                name="exercise_id"
                aria-label={`Oefening toevoegen aan ${dag.name}`}
                defaultValue=""
                className="min-h-12 flex-1 rounded-lg border border-clay bg-card px-3 text-base"
              >
                <option value="" disabled>
                  Bestaande oefening kiezen…
                </option>
                {nietOpDag.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>
              <button className="min-h-12 rounded-lg bg-rust px-4 font-display font-medium text-paper">
                Toevoegen
              </button>
            </form>

            <details className="mt-2">
              <summary className="min-h-11 cursor-pointer py-3 text-sm text-rust">
                Nieuwe oefening maken
              </summary>
              <form action={maakOefening} className="mt-1 space-y-3 rounded-xl border border-clay bg-card p-4">
                <input type="hidden" name="day_id" value={dag.id} />
                <label className="block text-xs text-ink/60">
                  naam
                  <input
                    name="name"
                    required
                    placeholder="Bijvoorbeeld: Chest fly"
                    className="mt-1 min-h-12 w-full rounded-lg border border-clay px-3 text-base"
                  />
                </label>
                <div className="flex items-end gap-3">
                  <label className="w-24 text-xs text-ink/60">
                    stap kg
                    <input
                      name="weight_step"
                      inputMode="decimal"
                      defaultValue="2.5"
                      className="tnum mt-1 min-h-12 w-full rounded-lg border border-clay px-2 text-center text-lg"
                    />
                  </label>
                  <label className="flex min-h-12 items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      name="uses_weight"
                      defaultChecked
                      className="size-5 accent-[#A6401F]"
                    />
                    met gewicht
                  </label>
                </div>
                <button className="min-h-12 w-full rounded-lg bg-rust px-4 font-display font-medium text-paper">
                  Aanmaken en toevoegen
                </button>
              </form>
            </details>
          </section>
        );
      })}

      <section className="mt-12">
        <h2 className="font-display text-xl font-semibold">Oefeningen</h2>
        <p className="mt-1 text-sm text-ink/60">
          Geldt voor alle dagen waar de oefening op staat.
        </p>
        <ul className="mt-3 rounded-xl border border-clay bg-card">
          {alleOefeningen.length === 0 ? (
            <li className="px-4 py-5 text-sm text-ink/60">
              Nog geen oefeningen. Maak er hierboven een aan.
            </li>
          ) : (
            alleOefeningen.map((o) => (
              <OefeningInstellingen key={o.id} oefening={o} />
            ))
          )}
        </ul>
      </section>

      <section className="mt-12">
        <h2 className="font-display text-xl font-semibold">Dag toevoegen</h2>
        <form action={maakDag} className="mt-3 flex gap-2">
          <input
            name="name"
            required
            placeholder="Naam van de dag"
            className="min-h-12 flex-1 rounded-lg border border-clay bg-card px-3 text-base"
          />
          <button className="min-h-12 rounded-lg border border-rust px-4 font-display font-medium text-rust">
            Toevoegen
          </button>
        </form>
      </section>
    </main>
  );
}
