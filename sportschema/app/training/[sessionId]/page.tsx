import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { progressieHint, type VorigeKeer } from "@/lib/progressie";
import TrainingScherm, { type OefeningRegel } from "./training-scherm";
import type { Exercise, OefeningInSchema } from "@/lib/types";

export const metadata = { title: "Training — Sportschema" };

export default async function TrainingPagina({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;
  const supabase = await createClient();

  const { data: sessie } = await supabase
    .from("sessions")
    .select("id, day_id, date, completed_at, day:workout_days(id, name)")
    .eq("id", sessionId)
    .maybeSingle();

  if (!sessie) notFound();
  const dag = sessie.day as unknown as { id: string; name: string };

  // Het schema van deze dag.
  const { data: regelsRuw } = await supabase
    .from("day_exercises")
    .select(
      "id, day_id, exercise_id, sort_order, target_sets, rep_min, rep_max, exercise:exercises(id, name, uses_weight, weight_step)",
    )
    .eq("day_id", sessie.day_id)
    .order("sort_order");

  const regels = (regelsRuw ?? []) as unknown as OefeningInSchema[];
  const oefeningIds = regels.map((r) => r.exercise_id);

  // Wat al gelogd is in deze training.
  const { data: eigenSets } = await supabase
    .from("set_logs")
    .select("exercise_id, set_number, weight, reps")
    .eq("session_id", sessionId);

  // Eerdere trainingen, om "vorige keer" en de progressie-hint te bepalen.
  const { data: eerdereSessies } = await supabase
    .from("sessions")
    .select("id, date, created_at")
    .lte("date", sessie.date)
    .neq("id", sessionId)
    .order("date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(40);

  const eerdereIds = (eerdereSessies ?? []).map((s) => s.id);
  const { data: eerdereSets } =
    eerdereIds.length > 0 && oefeningIds.length > 0
      ? await supabase
          .from("set_logs")
          .select("session_id, exercise_id, set_number, weight, reps")
          .in("session_id", eerdereIds)
          .in("exercise_id", oefeningIds)
          .order("set_number")
      : { data: [] };

  const oefeningen: OefeningRegel[] = regels.map((regel) => {
    let vorige: VorigeKeer | null = null;
    for (const s of eerdereSessies ?? []) {
      const sets = (eerdereSets ?? []).filter(
        (l) => l.session_id === s.id && l.exercise_id === regel.exercise_id,
      );
      if (sets.length > 0) {
        vorige = { date: s.date, sets };
        break;
      }
    }

    return {
      dayExerciseId: regel.id,
      exercise: regel.exercise as Exercise,
      targetSets: regel.target_sets,
      repMin: regel.rep_min,
      repMax: regel.rep_max,
      sets: (eigenSets ?? [])
        .filter((l) => l.exercise_id === regel.exercise_id)
        .map((l) => ({ set_number: l.set_number, weight: l.weight, reps: l.reps })),
      vorige,
      hint: progressieHint(
        vorige,
        regel.rep_max,
        regel.target_sets,
        regel.exercise as Exercise,
      ),
    };
  });

  return (
    <main className="mx-auto max-w-md px-5 py-8">
      <Link href="/" className="inline-flex min-h-11 items-center text-sm text-rust">
        ← Start
      </Link>

      {regels.length === 0 ? (
        <>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">
            {dag.name}
          </h1>
          <div className="mt-8 rounded-xl border border-clay bg-card p-5">
            <p className="font-display font-medium">Deze dag is nog leeg.</p>
            <p className="mt-2 text-sm text-ink/70">
              Zet er oefeningen op, dan kun je hier loggen.
            </p>
            <Link
              href="/schema"
              className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-rust px-4 font-display font-medium text-paper"
            >
              Naar het schema
            </Link>
          </div>
        </>
      ) : (
        <TrainingScherm
          sessionId={sessie.id}
          dagNaam={dag.name}
          datum={sessie.date}
          afgerond={sessie.completed_at !== null}
          oefeningen={oefeningen}
        />
      )}
    </main>
  );
}
