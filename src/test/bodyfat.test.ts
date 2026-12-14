import { describe, it, expect, vi } from "vitest";
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
import { navyBodyFat, navyMissing, bodyMasses, ageFrom } from "@/lib/bodyfat";

describe("Body Fat AI — US Navy", () => {
  it("homem: 178cm, pescoço 38, cintura 85 ≈ 16,4%", () => {
    expect(navyBodyFat({ sex: "male", heightCm: 178, neckCm: 38, waistCm: 85, hipCm: null })).toBeCloseTo(16.4, 1);
  });
  it("mulher: 165cm, pescoço 33, cintura 72, quadril 98 ≈ 27%", () => {
    expect(navyBodyFat({ sex: "female", heightCm: 165, neckCm: 33, waistCm: 72, hipCm: 98 })).toBeCloseTo(27, 0);
  });
  it("mulher sem quadril não calcula e pede o dado", () => {
    const i = { sex: "female" as const, heightCm: 165, neckCm: 33, waistCm: 72, hipCm: null };
    expect(navyBodyFat(i)).toBeNull();
    expect(navyMissing(i)).toEqual(["quadril"]);
  });
  it("sem sexo não calcula", () => {
    expect(navyBodyFat({ sex: null, heightCm: 178, neckCm: 38, waistCm: 85, hipCm: null })).toBeNull();
  });
  it("massa gorda e magra", () => { expect(bodyMasses(80, 20)).toEqual({ fat: 16, lean: 64 }); });
  it("idade", () => { expect(ageFrom("1990-06-15", new Date("2026-06-14T12:00:00"))).toBe(35); });
});

import { sanitizeRange } from "@/lib/bodyfat";
describe("faixa exploratória por foto", () => {
  it("faixa estreita é alargada para 4 pontos", () => { expect(sanitizeRange(20, 21)).toEqual({ low: 18.5, high: 22.5 }); });
  it("faixa implausível é descartada", () => { expect(sanitizeRange(1, 80)).toBeNull(); expect(sanitizeRange(null, 20)).toBeNull(); });
});
