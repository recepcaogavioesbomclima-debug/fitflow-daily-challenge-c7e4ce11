import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type Assessment = Database["public"]["Tables"]["body_assessments"]["Row"];
export type AssessmentInput = Database["public"]["Tables"]["body_assessments"]["Insert"];
export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type PhotoPose = "front" | "side" | "back";

export const BUCKET = "body-photos";

export async function currentUserId() {
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("Sessão expirada. Entre novamente.");
  return data.user.id;
}

export async function fetchProfile(): Promise<Profile | null> {
  const id = await currentUserId();
  const { data, error } = await supabase.from("profiles").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function updateProfile(patch: Partial<Pick<Profile, "full_name" | "height_cm" | "goal" | "body_consent_at" | "sex" | "birth_date">>) {
  const id = await currentUserId();
  const { error } = await supabase.from("profiles").upsert({ id, ...patch, updated_at: new Date().toISOString() });
  if (error) throw error;
}

export async function fetchAssessments(): Promise<Assessment[]> {
  const { data, error } = await supabase.from("body_assessments").select("*")
    .order("assessed_on", { ascending: true }).order("created_at", { ascending: true }).limit(500);
  if (error) throw error;
  return data ?? [];
}

export async function uploadPhoto(file: File, pose: PhotoPose) {
  const uid = await currentUserId();
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
  const path = `${uid}/${crypto.randomUUID()}-${pose}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type });
  if (error) throw error;
  return path;
}

export async function createAssessment(input: AssessmentInput) {
  const { error } = await supabase.from("body_assessments").insert(input);
  if (error) throw error;
}

export async function deleteAssessment(a: Assessment) {
  const paths = [a.photo_front, a.photo_side, a.photo_back].filter((p): p is string => !!p);
  const { error } = await supabase.from("body_assessments").delete().eq("id", a.id);
  if (error) throw error;
  if (paths.length) await supabase.storage.from(BUCKET).remove(paths);
}

/** Temporary (1h) links for private photos. */
export async function signPhotos(paths: string[]): Promise<Record<string, string>> {
  if (!paths.length) return {};
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrls(paths, 3600);
  if (error) throw error;
  const out: Record<string, string> = {};
  for (const d of data ?? []) if (d.path && d.signedUrl) out[d.path] = d.signedUrl;
  return out;
}

/** BMI = kg / m². Returns null when data is missing. */
export function bmi(weightKg: number | null | undefined, heightCm: number | null | undefined) {
  if (!weightKg || !heightCm) return null;
  const m = heightCm / 100;
  return Math.round((weightKg / (m * m)) * 10) / 10;
}

/** Difference between the latest and the previous value of a field, ignoring empty records. */
export function latestDelta(list: Assessment[], key: keyof Assessment) {
  const vals = list.map((a) => a[key]).filter((v): v is number => typeof v === "number");
  if (!vals.length) return { value: null, delta: null };
  const value = vals[vals.length - 1]!;
  const delta = vals.length > 1 ? Math.round((value - vals[vals.length - 2]!) * 10) / 10 : null;
  return { value, delta };
}
