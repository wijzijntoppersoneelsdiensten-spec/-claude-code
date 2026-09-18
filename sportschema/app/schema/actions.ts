"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

async function client() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Je bent uitgelogd. Log opnieuw in.");
  return { supabase, user };
}

/** Zet een bestaande oefening onderaan een trainingsdag. */
export async function voegToeAanDag(formData: FormData) {
  const dayId = String(formData.get("day_id"));
  const exerciseId = String(formData.get("exercise_id"));
  if (!exerciseId) return;

  const { supabase } = await client();

  const { data: laatste } = await supabase
    .from("day_exercises")
    .select("sort_order")
    .eq("day_id", dayId)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { error } = await supabase.from("day_exercises").insert({
    day_id: dayId,
    exercise_id: exerciseId,
    sort_order: (laatste?.sort_order ?? 0) + 1,
  });

  if (error) {
    throw new Error(
      error.code === "23505"
        ? "Die oefening staat al op deze dag."
        : "Toevoegen lukte niet. Probeer het nog eens.",
    );
  }
  revalidatePath("/schema");
}

/** Maakt een nieuwe oefening en zet hem meteen op de dag. */
export async function maakOefening(formData: FormData) {
  const naam = String(formData.get("name") ?? "").trim();
  const dayId = String(formData.get("day_id") ?? "");
  const metGewicht = formData.get("uses_weight") === "on";
  const stap = Number(formData.get("weight_step") ?? 2.5);
  if (!naam) return;

  const { supabase, user } = await client();

  const { data: oefening, error } = await supabase
    .from("exercises")
    .insert({
      user_id: user.id,
      name: naam,
      uses_weight: metGewicht,
      weight_step: Number.isFinite(stap) && stap > 0 ? stap : 2.5,
    })
    .select("id")
    .single();

  if (error || !oefening) {
    throw new Error(
      error?.code === "23505"
        ? `"${naam}" bestaat al. Kies hem uit de lijst.`
        : "De oefening kon niet worden aangemaakt. Probeer het nog eens.",
    );
  }

  if (dayId) {
    const data = new FormData();
    data.set("day_id", dayId);
    data.set("exercise_id", oefening.id);
    await voegToeAanDag(data);
  }
  revalidatePath("/schema");
}

/** Haalt een oefening van een dag af. De geschiedenis blijft bewaard. */
export async function haalVanDag(formData: FormData) {
  const id = String(formData.get("day_exercise_id"));
  const { supabase } = await client();

  const { error } = await supabase.from("day_exercises").delete().eq("id", id);
  if (error) throw new Error("Verwijderen lukte niet. Probeer het nog eens.");
  revalidatePath("/schema");
}

/** Schuift een oefening een plek omhoog of omlaag binnen de dag. */
export async function verplaats(formData: FormData) {
  const id = String(formData.get("day_exercise_id"));
  const richting = String(formData.get("richting")); // "omhoog" | "omlaag"
  const { supabase } = await client();

  const { data: rij } = await supabase
    .from("day_exercises")
    .select("id, day_id, sort_order")
    .eq("id", id)
    .single();
  if (!rij) return;

  const omhoog = richting === "omhoog";
  const { data: buur } = await supabase
    .from("day_exercises")
    .select("id, sort_order")
    .eq("day_id", rij.day_id)
    [omhoog ? "lt" : "gt"]("sort_order", rij.sort_order)
    .order("sort_order", { ascending: !omhoog })
    .limit(1)
    .maybeSingle();
  if (!buur) return;

  await supabase
    .from("day_exercises")
    .update({ sort_order: buur.sort_order })
    .eq("id", rij.id);
  await supabase
    .from("day_exercises")
    .update({ sort_order: rij.sort_order })
    .eq("id", buur.id);

  revalidatePath("/schema");
}

/** Maakt een trainingsdag aan (Push, Pull, Legs, of iets eigens). */
export async function maakDag(formData: FormData) {
  const naam = String(formData.get("name") ?? "").trim();
  if (!naam) return;
  const { supabase, user } = await client();

  const { data: laatste } = await supabase
    .from("workout_days")
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { error } = await supabase.from("workout_days").insert({
    user_id: user.id,
    name: naam,
    sort_order: (laatste?.sort_order ?? 0) + 1,
  });
  if (error) {
    throw new Error(
      error.code === "23505"
        ? `De dag "${naam}" bestaat al.`
        : "De dag kon niet worden aangemaakt. Probeer het nog eens.",
    );
  }
  revalidatePath("/schema");
  revalidatePath("/");
}
