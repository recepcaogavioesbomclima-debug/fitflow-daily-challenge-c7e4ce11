import { describe, it, expect, vi } from "vitest";
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
import { bmi, latestDelta, type Assessment } from "@/lib/evolution";

describe("evolução", () => {
  it("IMC = peso / altura²", () => { expect(bmi(72.4, 175)).toBe(23.6); });
  it("sem altura não calcula IMC", () => { expect(bmi(72, null)).toBeNull(); });
  it("diferença ignora avaliações sem o dado", () => {
    const list = [{ weight_kg: 74 }, { weight_kg: null }, { weight_kg: 72.5 }] as Assessment[];
    expect(latestDelta(list, "weight_kg")).toEqual({ value: 72.5, delta: -1.5 });
  });
});
