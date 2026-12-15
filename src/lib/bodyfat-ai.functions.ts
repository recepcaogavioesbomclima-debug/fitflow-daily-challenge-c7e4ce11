import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { runBodyFatAI } from "./bodyfat-ai.server";

export const analyzeBodyFat = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    mode: z.enum(["visual", "trend"]),
    photos: z.array(z.string().min(1).max(300)).max(3).default([]),
    sex: z.enum(["male", "female"]).optional(),
  }).parse(d))
  .handler(async ({ data, context }) => runBodyFatAI(context.supabase, context.userId, data));
