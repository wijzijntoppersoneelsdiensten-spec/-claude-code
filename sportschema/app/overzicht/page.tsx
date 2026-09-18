import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { datum, setsSamenvatting } from "@/lib/format";

export const metadata = { title: "Overzicht — Sportschema" };

const MAX_KOLOMMEN = 12;

export default async function OverzichtPagina() {
  const supabase = await createClient();

  const [{ data: dagen }, { data: sessies }] = await Promise.all([
    supabase.from("workout_days").select("id, name, sort_order").order("sort_order"),
    supabase
      .from("sessions")
      .select("id, day_id, date")
      .order("date", { ascending: false })
      .order("created_at", { ascending: false }),
  ]);

  // Per dag de laatste trainingen, oudste links.
  const perDag = (dagen ?? []).map((dag) => ({
    dag,
    sessies: (sessies ?? [])
      .filter((s) => s.day_id === dag.id)
      .slice(0, MAX_KOLOMMEN)
      .reverse(),
  }));

  const sessieIds = perDag.flatMap((d) => d.sessies.map((s) => s.id));

  type Log = {
    session_id: string;
    set_number: number;
    weight: number | null;
    reps: number | null;
    exercise: { id: string; name: string; uses_weight: boolean };
  };

  const { data: logsRuw } = sessieIds.length
    ? await supabase
        .from("set_logs")
        .select(
          "session_id, set_number, weight, reps, exercise:exercises(id, name, uses_weight)",
        )
        .in("session_id", sessieIds)
        .order("set_number")
    : { data: [] };
  const logs = (logsRuw ?? []) as unknown as Log[];

  const { data: schema } = await supabase
    .from("day_exercises")
    .select("day_id, exercise_id, sort_order, exercise:exercises(id, name, uses_weight)")
    .order("sort_order");

  type SchemaRegel = {
    day_id: string;
    exercise_id: string;
    sort_order: number;
    exercise: { id: string; name: string; uses_weight: boolean };
  };
  const schemaRegels = (schema ?? []) as unknown as SchemaRegel[];

  return (
    <main className="mx-auto max-w-3xl px-5 py-8">
      <Link href="/" className="inline-flex min-h-11 items-center text-sm text-rust">
        ← Start
      </Link>
      <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">
        Overzicht
      </h1>
      <p className="mt-2 text-sm text-ink/60">
        Elke kolom is een training, oudste links. Schuif opzij voor meer.
      </p>

      {perDag.map(({ dag, sessies }) => {
        const opSchema = schemaRegels.filter((r) => r.day_id === dag.id);
        const idsInLogs = new Set(
          logs
            .filter((l) => sessies.some((s) => s.id === l.session_id))
            .map((l) => l.exercise.id),
        );

        // Oefeningen van het schema, plus oefeningen die er ooit op stonden.
        const rijen = [
          ...opSchema.map((r) => r.exercise),
          ...[...idsInLogs]
            .filter((id) => !opSchema.some((r) => r.exercise_id === id))
            .map(
              (id) => logs.find((l) => l.exercise.id === id)!.exercise,
            ),
        ];

        return (
          <section key={dag.id} className="mt-8">
            <h2 className="font-display text-xl font-semibold">{dag.name}</h2>

            {sessies.length === 0 || rijen.length === 0 ? (
              <p className="mt-2 rounded-xl border border-clay bg-card px-4 py-5 text-sm text-ink/60">
                Nog niets gelogd voor deze dag. Zodra je traint, vult deze tabel
                zich vanzelf.
              </p>
            ) : (
              <div className="mt-3 overflow-x-auto rounded-xl border border-clay bg-card">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr>
                      <th className="sticky left-0 z-10 min-w-40 border-b border-clay bg-card px-3 py-2 text-left font-display text-xs font-medium text-ink/50">
                        oefening
                      </th>
                      {sessies.map((s, i) => (
                        <th
                          key={s.id}
                          className="tnum min-w-24 border-b border-l border-clay px-3 py-2 text-left text-xs font-normal text-ink/50"
                        >
                          <span className="block text-ink/70">{i + 1}</span>
                          {datum(s.date)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rijen.map((oefening) => (
                      <tr key={oefening.id}>
                        <th className="sticky left-0 z-10 border-b border-clay/60 bg-card px-3 py-2 text-left font-normal">
                          <Link
                            href={`/oefening/${oefening.id}`}
                            className="underline decoration-clay underline-offset-4"
                          >
                            {oefening.name}
                          </Link>
                        </th>
                        {sessies.map((s) => {
                          const sets = logs.filter(
                            (l) =>
                              l.session_id === s.id &&
                              l.exercise.id === oefening.id,
                          );
                          return (
                            <td
                              key={s.id}
                              className="tnum whitespace-nowrap border-b border-l border-clay/60 px-3 py-2 text-ink/80"
                            >
                              {setsSamenvatting(sets, oefening.uses_weight) || (
                                <span className="text-ink/25">–</span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        );
      })}
    </main>
  );
}
