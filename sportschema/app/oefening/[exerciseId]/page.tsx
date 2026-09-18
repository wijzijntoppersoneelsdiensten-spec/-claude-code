import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { datum, kg, setsSamenvatting } from "@/lib/format";
import GewichtGrafiek from "@/components/gewicht-grafiek";

export default async function OefeningPagina({
  params,
}: {
  params: Promise<{ exerciseId: string }>;
}) {
  const { exerciseId } = await params;
  const supabase = await createClient();

  const { data: oefening } = await supabase
    .from("exercises")
    .select("id, name, uses_weight, weight_step")
    .eq("id", exerciseId)
    .maybeSingle();

  if (!oefening) notFound();

  const { data: logs } = await supabase
    .from("set_logs")
    .select(
      "set_number, weight, reps, session:sessions!inner(id, date, day:workout_days(name))",
    )
    .eq("exercise_id", exerciseId)
    .order("set_number");

  type Log = {
    set_number: number;
    weight: number | null;
    reps: number | null;
    session: { id: string; date: string; day: { name: string } };
  };

  const perSessie = new Map<
    string,
    { datum: string; dag: string; sets: Log[] }
  >();

  for (const log of (logs ?? []) as unknown as Log[]) {
    const bestaand = perSessie.get(log.session.id);
    if (bestaand) bestaand.sets.push(log);
    else
      perSessie.set(log.session.id, {
        datum: log.session.date,
        dag: log.session.day?.name ?? "",
        sets: [log],
      });
  }

  const sessies = [...perSessie.values()].sort((a, b) =>
    b.datum.localeCompare(a.datum),
  );

  const punten = [...sessies]
    .reverse()
    .map((s) => {
      const gewichten = s.sets
        .map((l) => l.weight)
        .filter((w): w is number => w !== null);
      return gewichten.length
        ? { datum: s.datum, gewicht: Math.max(...gewichten) }
        : null;
    })
    .filter((p): p is { datum: string; gewicht: number } => p !== null);

  return (
    <main className="mx-auto max-w-md px-5 py-8">
      <Link href="/" className="inline-flex min-h-11 items-center text-sm text-rust">
        ← Start
      </Link>
      <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight">
        {oefening.name}
      </h1>
      <p className="mt-1 text-sm text-ink/50">
        {sessies.length === 0
          ? "Nog niets gelogd"
          : `${sessies.length} ${sessies.length === 1 ? "training" : "trainingen"} gelogd`}
      </p>

      {oefening.uses_weight ? <GewichtGrafiek punten={punten} /> : null}

      {sessies.length === 0 ? (
        <div className="mt-6 rounded-xl border border-clay bg-card p-5">
          <p className="font-display font-medium">Nog geen geschiedenis.</p>
          <p className="mt-2 text-sm text-ink/70">
            Zodra je deze oefening een keer logt, staat hij hier met datum,
            gewicht en reps.
          </p>
        </div>
      ) : (
        <ul className="mt-4 rounded-xl border border-clay bg-card">
          {sessies.map((s) => (
            <li key={s.datum + s.dag} className="border-t border-clay/70 px-4 py-3 first:border-t-0">
              <div className="flex items-baseline justify-between gap-3">
                <span className="tnum text-sm">{datum(s.datum)}</span>
                <span className="text-xs text-ink/45">{s.dag}</span>
              </div>
              <p className="tnum mt-1 text-lg">
                {setsSamenvatting(
                  s.sets.sort((a, b) => a.set_number - b.set_number),
                  oefening.uses_weight,
                )}
              </p>
              <p className="tnum mt-0.5 text-xs text-ink/45">
                {s.sets
                  .map(
                    (l) =>
                      `set ${l.set_number}: ${
                        oefening.uses_weight && l.weight !== null
                          ? `${kg(l.weight)} kg × `
                          : ""
                      }${l.reps ?? "–"}`,
                  )
                  .join("   ")}
              </p>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
