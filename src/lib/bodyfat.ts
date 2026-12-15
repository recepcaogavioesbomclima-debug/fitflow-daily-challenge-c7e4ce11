import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type BodyFatRecord = Database["public"]["Tables"]["body_fat_records"]["Row"];
export type BodyFatInsert = Database["public"]["Tables"]["body_fat_records"]["Insert"];
export type Sex = "male" | "female";

export const KIND_LABEL = {
  formula: "Estimado por fórmula",
  bioimpedance: "Informado por bioimpedância",
  visual: "Análise visual por foto",
} as const;

export const NAVY_MARGIN = "Margem de erro típica: cerca de ±3 a 4 pontos percentuais em relação a métodos de referência (DEXA).";

export type NavyInput = { sex: Sex | null; heightCm: number | null; neckCm: number | null; waistCm: number | null; hipCm: number | null };

/** Lists which data the US Navy method still needs. Empty list = can calculate. */
export function navyMissing(i: NavyInput): string[] {
  const m: string[] = [];
  if (!i.sex) m.push("sexo biológico");
  if (!i.heightCm) m.push("altura");
  if (!i.neckCm) m.push("pescoço");
  if (!i.waistCm) m.push("cintura");
  if (i.sex === "female" && !i.hipCm) m.push("quadril");
  return m;
}

/** US Navy circumference method (Hodgdon & Beckett), measures in cm. Returns null when data is missing or invalid. */
export function navyBodyFat(i: NavyInput): number | null {
  if (navyMissing(i).length) return null;
  const h = i.heightCm!, n = i.neckCm!, w = i.waistCm!;
  let pct: number;
  if (i.sex === "male") {
    if (w - n <= 0) return null;
    pct = 495 / (1.0324 - 0.19077 * Math.log10(w - n) + 0.15456 * Math.log10(h)) - 450;
  } else {
    const x = w + i.hipCm! - n;
    if (x <= 0) return null;
    pct = 495 / (1.29579 - 0.35004 * Math.log10(x) + 0.221 * Math.log10(h)) - 450;
  }
  if (!Number.isFinite(pct) || pct < 2 || pct > 70) return null;
  return Math.round(pct * 10) / 10;
}

/** Fat mass and fat-free mass in kg; null without weight or percentage. */
export function bodyMasses(weightKg: number | null | undefined, pct: number | null | undefined) {
  if (!weightKg || pct == null) return null;
  const fat = Math.round(weightKg * pct) / 100;
  return { fat: Math.round(fat * 10) / 10, lean: Math.round((weightKg - fat) * 10) / 10 };
}

export function ageFrom(birth: string | null | undefined, on = new Date()) {
  if (!birth) return null;
  const b = new Date(birth + "T12:00:00");
  let a = on.getFullYear() - b.getFullYear();
  if (on.getMonth() < b.getMonth() || (on.getMonth() === b.getMonth() && on.getDate() < b.getDate())) a--;
  return a;
}

export async function fetchBodyFat(): Promise<BodyFatRecord[]> {
  const { data, error } = await supabase.from("body_fat_records").select("*")
    .order("assessed_on", { ascending: true }).order("created_at", { ascending: true }).limit(500);
  if (error) throw error;
  return data ?? [];
}

export async function createBodyFat(input: BodyFatInsert) {
  const { error } = await supabase.from("body_fat_records").insert(input);
  if (error) throw error;
}

export async function deleteBodyFat(r: BodyFatRecord) {
  const { error } = await supabase.from("body_fat_records").delete().eq("id", r.id);
  if (error) throw error;
  const paths = [r.photo_front, r.photo_side, r.photo_back].filter((p): p is string => !!p);
  if (paths.length) await supabase.storage.from("body-photos").remove(paths);
}

export type Level = "baixa" | "moderada" | "alta";
export type VisualReport = {
  is_body: boolean;
  summary: string;
  fat_distribution: { level: Level; note: string };
  muscle_definition: { level: Level; note: string };
  symmetry: { level: Level; note: string };
  highlights: string[];
  evolution: string | null;
  range_low: number | null;
  range_high: number | null;
  /** Fields below exist only on reports made with the visual-estimate prompt. */
  apparent_minor?: boolean;
  abdominal_region?: string;
  overall?: string;
  central?: number | null;
  confidence?: Confidence;
  sex?: Sex;
};
export type Confidence = "baixo" | "moderado" | "alto";

/** Simplified visual reference bands (upper bound exclusive). Not clinical classes or ideal values. */
export const VISUAL_BANDS: Record<Sex, { below: number; label: string; desc: string }[]> = {
  male: [
    { below: 15, label: "Até 14%", desc: "Maior definição muscular" },
    { below: 21, label: "15% a 20%", desc: "Definição moderada" },
    { below: 30, label: "21% a 29%", desc: "Menor definição muscular e maior gordura aparente" },
    { below: Infinity, label: "30% ou mais", desc: "Maior acúmulo de gordura corporal aparente" },
  ],
  female: [
    { below: 20, label: "Até 19%", desc: "Maior definição muscular" },
    { below: 25, label: "20% a 24%", desc: "Definição moderada" },
    { below: 35, label: "25% a 34%", desc: "Menor definição muscular e maior gordura aparente" },
    { below: Infinity, label: "35% ou mais", desc: "Maior acúmulo de gordura corporal aparente" },
  ],
};
export function visualBandIndex(sex: Sex, pct: number) { return VISUAL_BANDS[sex].findIndex((b) => pct < b.below); }

/** Central guess of a photo-only range: kept inside the range, defaults to its middle. */
export function centralOf(range: { low: number; high: number }, central: number | null | undefined) {
  const c = central != null && Number.isFinite(central) ? central : (range.low + range.high) / 2;
  return Math.round(Math.min(Math.max(c, range.low), range.high));
}

export const VISUAL_WARNING = "IMPORTANTE: Este resultado é apenas uma SUPOSIÇÃO baseada na análise visual da fotografia. Não representa uma medição real do percentual de gordura corporal. A iluminação, postura, ângulo da câmera, retenção de líquidos e desenvolvimento muscular podem alterar significativamente a percepção visual. Para obter um resultado mais preciso, recomenda-se realizar uma avaliação física com bioimpedância ou outros métodos apropriados.";

/** Keeps a photo-only exploratory range only when plausible and wide enough to not fake precision (≥4 points). */
export function sanitizeRange(low: number | null, high: number | null) {
  if (low == null || high == null || !Number.isFinite(low) || !Number.isFinite(high)) return null;
  if (low < 3 || high > 60 || high <= low) return null;
  if (high - low < 4) { const mid = (low + high) / 2; return { low: Math.round((mid - 2) * 10) / 10, high: Math.round((mid + 2) * 10) / 10 }; }
  return { low: Math.round(low * 10) / 10, high: Math.round(high * 10) / 10 };
}

export const LEVEL_PCT: Record<Level, number> = { baixa: 33, moderada: 66, alta: 100 };
