/** Leest de Supabase-instellingen uit .env.local en geeft een nette fout als ze ontbreken. */
export function supabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error(
      "Supabase-instellingen ontbreken. Zet NEXT_PUBLIC_SUPABASE_URL en " +
        "NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local (zie .env.example).",
    );
  }
  return { url, key };
}
