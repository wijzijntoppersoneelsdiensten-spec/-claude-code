"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { kg, setsSamenvatting, datum } from "@/lib/format";
import type { Exercise } from "@/lib/types";
import type { VorigeKeer } from "@/lib/progressie";
import { rondAf, verwijderTraining } from "../actions";

export type OefeningRegel = {
  dayExerciseId: string;
  exercise: Exercise;
  targetSets: number;
  repMin: number;
  repMax: number;
  sets: { set_number: number; weight: number | null; reps: number | null }[];
  vorige: VorigeKeer | null;
  hint: string | null;
};

type Rij = { gewicht: string; reps: string };

/** "12,5" en "12.5" worden allebei 12,5. Leeg wordt null. */
function naarGetal(tekst: string): number | null {
  const schoon = tekst.replace(",", ".").trim();
  if (schoon === "") return null;
  const getal = Number(schoon);
  return Number.isFinite(getal) ? getal : null;
}

export default function TrainingScherm({
  sessionId,
  dagNaam,
  datum: sessieDatum,
  afgerond,
  oefeningen,
}: {
  sessionId: string;
  dagNaam: string;
  datum: string;
  afgerond: boolean;
  oefeningen: OefeningRegel[];
}) {
  return (
    <>
      <header className="mt-2 flex items-baseline justify-between gap-3">
        <h1 className="font-display text-3xl font-semibold tracking-tight">
          {dagNaam}
        </h1>
        <p className="text-sm text-ink/50">
          {datum(sessieDatum)}
          {afgerond ? <span className="text-olive"> · afgerond</span> : null}
        </p>
      </header>

      <div className="mt-6 space-y-4">
        {oefeningen.map((regel) => (
          <OefeningBlok
            key={regel.dayExerciseId}
            sessionId={sessionId}
            regel={regel}
          />
        ))}
      </div>

      {afgerond ? (
        <Link
          href="/"
          className="mt-8 flex min-h-14 w-full items-center justify-center rounded-xl border border-olive font-display font-medium text-olive"
        >
          Terug naar start
        </Link>
      ) : (
        <form action={rondAf} className="mt-8">
          <input type="hidden" name="session_id" value={sessionId} />
          <button className="min-h-14 w-full rounded-xl bg-rust font-display text-lg font-medium text-paper">
            Training afronden
          </button>
        </form>
      )}

      <details className="mt-4">
        <summary className="min-h-11 cursor-pointer py-3 text-center text-sm text-ink/40">
          Deze training weggooien
        </summary>
        <form action={verwijderTraining} className="mt-1">
          <input type="hidden" name="session_id" value={sessionId} />
          <button className="min-h-12 w-full rounded-lg border border-rust/40 text-sm text-rust">
            Ja, weggooien. Alles van deze training is dan weg.
          </button>
        </form>
      </details>
    </>
  );
}

function OefeningBlok({
  sessionId,
  regel,
}: {
  sessionId: string;
  regel: OefeningRegel;
}) {
  const metGewicht = regel.exercise.uses_weight;
  const stap = Number(regel.exercise.weight_step) || 2.5;

  // Gewicht staat vooraf ingevuld met dat van de vorige keer.
  const vorigGewicht = (setNummer: number): string => {
    if (!metGewicht || !regel.vorige) return "";
    const zelfdeSet = regel.vorige.sets.find((s) => s.set_number === setNummer);
    const laatste = regel.vorige.sets.at(-1);
    return kg(zelfdeSet?.weight ?? laatste?.weight ?? null);
  };

  const [rijen, setRijen] = useState<Rij[]>(() =>
    Array.from({ length: regel.targetSets }, (_, i) => {
      const gelogd = regel.sets.find((s) => s.set_number === i + 1);
      return {
        gewicht: gelogd
          ? kg(gelogd.weight)
          : vorigGewicht(i + 1),
        reps: gelogd?.reps != null ? String(gelogd.reps) : "",
      };
    }),
  );
  const [status, setStatus] = useState<"rust" | "bewaard" | "fout">("rust");

  async function bewaar(setNummer: number, rij: Rij) {
    const supabase = createClient();
    const reps = naarGetal(rij.reps);

    // Zonder reps is het geen set: eventuele eerdere regel gaat weg.
    if (reps === null) {
      const { error } = await supabase
        .from("set_logs")
        .delete()
        .eq("session_id", sessionId)
        .eq("exercise_id", regel.exercise.id)
        .eq("set_number", setNummer);
      setStatus(error ? "fout" : "bewaard");
      return;
    }

    const { error } = await supabase.from("set_logs").upsert(
      {
        session_id: sessionId,
        exercise_id: regel.exercise.id,
        set_number: setNummer,
        weight: metGewicht ? naarGetal(rij.gewicht) : null,
        reps,
      },
      { onConflict: "session_id,exercise_id,set_number" },
    );
    setStatus(error ? "fout" : "bewaard");
  }

  function wijzig(index: number, veld: keyof Rij, waarde: string) {
    setRijen((oud) =>
      oud.map((r, i) => (i === index ? { ...r, [veld]: waarde } : r)),
    );
  }

  /** Reps van set 1 overnemen in de sets die nog leeg zijn. */
  async function repsKlaar(index: number) {
    const rij = rijen[index];
    await bewaar(index + 1, rij);

    if (index !== 0 || rij.reps.trim() === "") return;

    const teVullen = rijen
      .map((r, i) => ({ r, i }))
      .filter(({ r, i }) => i > 0 && r.reps.trim() === "");
    if (teVullen.length === 0) return;

    const nieuw = rijen.map((r, i) =>
      teVullen.some((t) => t.i === i)
        ? { gewicht: r.gewicht || rij.gewicht, reps: rij.reps }
        : r,
    );
    setRijen(nieuw);
    for (const { i } of teVullen) await bewaar(i + 1, nieuw[i]);
  }

  function pasGewichtAan(index: number, richting: 1 | -1) {
    const huidig = naarGetal(rijen[index].gewicht) ?? 0;
    const nieuweWaarde = Math.max(0, Math.round((huidig + richting * stap) * 2) / 2);
    const nieuw = rijen.map((r, i) =>
      i === index ? { ...r, gewicht: kg(nieuweWaarde) } : r,
    );
    setRijen(nieuw);
    bewaar(index + 1, nieuw[index]);
  }

  return (
    <section className="rounded-xl border border-clay bg-card px-4 py-4">
      <div className="flex items-baseline justify-between gap-3">
        <Link
          href={`/oefening/${regel.exercise.id}`}
          className="font-display text-lg font-medium underline decoration-clay underline-offset-4"
        >
          {regel.exercise.name}
        </Link>
        <span className="shrink-0 text-xs text-ink/50">
          {regel.targetSets} sets · {regel.repMin}-{regel.repMax}
        </span>
      </div>

      {regel.vorige ? (
        <p className="tnum mt-1 text-xs text-ink/45">
          vorige:{" "}
          {setsSamenvatting(regel.vorige.sets, metGewicht) || "niets gelogd"}
        </p>
      ) : (
        <p className="mt-1 text-xs text-ink/45">eerste keer</p>
      )}

      {regel.hint ? (
        <p className="mt-2 border-l-2 border-ember bg-ember/10 px-3 py-2 text-xs text-ink/80">
          {regel.hint}
        </p>
      ) : null}

      <div className="mt-3">
        <div className="grid grid-cols-[1.25rem_1fr_4.5rem] items-center gap-2 pb-1 text-[0.7rem] uppercase tracking-wide text-ink/40">
          <span>set</span>
          <span className="text-center">{metGewicht ? "kg" : ""}</span>
          <span className="text-center">reps</span>
        </div>

        {rijen.map((rij, i) => (
          <div
            key={i}
            className="grid grid-cols-[1.25rem_1fr_4.5rem] items-center gap-2 border-t border-clay/60 py-2"
          >
            <span className="tnum text-sm text-rust">{i + 1}</span>

            {metGewicht ? (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label={`${kg(stap)} kg eraf, set ${i + 1}`}
                  onClick={() => pasGewichtAan(i, -1)}
                  className="size-11 shrink-0 rounded-lg border border-clay text-lg text-ink/70"
                >
                  −
                </button>
                <input
                  type="text"
                  inputMode="decimal"
                  pattern="[0-9]*[.,]?[0-9]*"
                  aria-label={`Gewicht in kg, set ${i + 1}`}
                  value={rij.gewicht}
                  onChange={(e) => wijzig(i, "gewicht", e.target.value)}
                  onFocus={(e) => e.currentTarget.select()}
                  onBlur={() => bewaar(i + 1, rijen[i])}
                  className="tnum min-h-12 w-full min-w-0 rounded-lg border border-clay px-1 text-center text-lg"
                />
                <button
                  type="button"
                  aria-label={`${kg(stap)} kg erbij, set ${i + 1}`}
                  onClick={() => pasGewichtAan(i, 1)}
                  className="size-11 shrink-0 rounded-lg border border-clay text-lg text-ink/70"
                >
                  +
                </button>
              </div>
            ) : (
              <span className="text-center text-xs text-ink/35">
                lichaamsgewicht
              </span>
            )}

            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              aria-label={`Herhalingen, set ${i + 1}`}
              value={rij.reps}
              onChange={(e) => wijzig(i, "reps", e.target.value)}
              onFocus={(e) => e.currentTarget.select()}
              onBlur={() => repsKlaar(i)}
              className="tnum min-h-12 w-full rounded-lg border border-clay px-1 text-center text-lg"
            />
          </div>
        ))}
      </div>

      <p
        className={`mt-2 h-4 text-xs ${
          status === "fout" ? "text-rust" : "text-olive"
        }`}
        aria-live="polite"
      >
        {status === "bewaard"
          ? "opgeslagen"
          : status === "fout"
            ? "Opslaan lukte niet. Controleer je verbinding en tik het veld opnieuw aan."
            : ""}
      </p>
    </section>
  );
}
