import { streamResponse, GatewayError, PaymentRequiredError, RateLimitError } from "@lovable.dev/ai-gateway";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { sanitizeRange, type VisualReport } from "./bodyfat";

const lvl = { type: "object", additionalProperties: false, required: ["level", "note"], properties: { level: { type: "string", enum: ["baixa", "moderada", "alta"] }, note: { type: "string" } } };
const REPORT_FORMAT = { type: "json_schema" as const, name: "visual_report", strict: true, schema: {
  type: "object", additionalProperties: false,
  required: ["is_body", "summary", "fat_distribution", "muscle_definition", "symmetry", "highlights", "evolution", "range_low", "range_high"],
  properties: { is_body: { type: "boolean" }, summary: { type: "string" }, fat_distribution: lvl, muscle_definition: lvl, symmetry: lvl,
    highlights: { type: "array", items: { type: "string" } }, evolution: { type: ["string", "null"] },
    range_low: { type: ["number", "null"] }, range_high: { type: ["number", "null"] } } } };

const RULES = `Você é o assistente Body Fat AI do app FIT AI. Responda em português do Brasil, em texto simples, curto (até 180 palavras), com tópicos.
Regras obrigatórias:
- Fotos nunca geram um percentual medido; no máximo uma faixa exploratória não validada, quando pedida.
- Não diagnostique doenças, não prometa resultados, não prescreva tratamentos ou dietas.
- Não classifique a pessoa como saudável ou não saudável.
- Nunca trate percentual de fórmula, de bioimpedância e análise visual como medições equivalentes; compare cada tipo só com ele mesmo.
- Termine recomendando acompanhamento com personal ou nutricionista.`;

type Input = { mode: "visual" | "trend"; photos: string[] };

export async function runBodyFatAI(sb: SupabaseClient<Database>, userId: string, input: Input) {
  try {
    if (input.mode === "visual") {
      const own = input.photos.filter((p) => p.startsWith(`${userId}/`));
      if (!own.length) return { text: null, report: null, error: "Envie ao menos uma foto." };
      const images: { type: "input_image"; image_url: string; detail: "auto" }[] = [];
      for (const path of own) {
        const { data: blob, error } = await sb.storage.from("body-photos").download(path);
        if (error || !blob) return { text: null, report: null, error: "Não foi possível ler as fotos." };
        const b64 = Buffer.from(await blob.arrayBuffer()).toString("base64");
        images.push({ type: "input_image", image_url: `data:${blob.type || "image/jpeg"};base64,${b64}`, detail: "auto" });
      }
      const { data: prev } = await sb.from("body_fat_records").select("assessed_on,ai_report,ai_analysis")
        .eq("user_id", userId).eq("kind", "visual").order("created_at", { ascending: false }).limit(1);
      const p0 = prev?.[0];
      const prevSummary = p0 ? `${p0.assessed_on}: ${(p0.ai_report as { summary?: string } | null)?.summary ?? p0.ai_analysis ?? ""}` : "nenhuma";
      const raw = await ask([
        { type: "input_text" as const, text: `Analise visualmente estas fotos corporais (frente, lado, costas) e responda SOMENTE no JSON pedido.
- summary: 1-2 frases sobre a composição visual.
- fat_distribution / muscle_definition / symmetry: level (baixa, moderada ou alta = quanto a característica é aparente) e note com até 25 palavras sobre as regiões visíveis.
- highlights: até 3 observações curtas.
- evolution: compare com a análise visual anterior (${prevSummary}); null se "nenhuma".
- range_low/range_high: faixa EXPLORATÓRIA e NÃO VALIDADA de % de gordura com largura mínima de 4 pontos, ou null se as fotos não permitirem. Nunca dê um número único.
- is_body=false (e o resto vazio/null) se as imagens não mostrarem um corpo.` },
        ...images,
      ], REPORT_FORMAT);
      const r = JSON.parse(raw) as VisualReport;
      if (!r.is_body) return { text: null, report: null, error: "As fotos não mostram o corpo com clareza. Tente outras fotos." };
      r.highlights = r.highlights.slice(0, 3);
      const range = sanitizeRange(r.range_low, r.range_high);
      r.range_low = range?.low ?? null; r.range_high = range?.high ?? null;
      return { text: r.summary, report: r, error: null };
    }
    const { data: rows, error } = await sb.from("body_fat_records")
      .select("assessed_on,kind,method,weight_kg,body_fat_pct,fat_mass_kg,lean_mass_kg,waist_cm,neck_cm,hip_cm")
      .eq("user_id", userId).neq("kind", "visual").order("assessed_on").limit(60);
    if (error) return { text: null, report: null, error: "Não foi possível ler seu histórico." };
    if (!rows || rows.length < 2) return { text: null, report: null, error: "São necessárias pelo menos 2 avaliações para interpretar a evolução." };
    return { text: await ask([{ type: "input_text" as const, text: `Interprete a evolução da composição corporal destes registros reais (JSON). Explique mudanças de peso, medidas e percentual, separadas por tipo de método, e tendências. Dados:\n${JSON.stringify(rows)}` }]), report: null, error: null };
  } catch (e) {
    if (e instanceof SyntaxError) return { text: null, report: null, error: "A IA devolveu uma resposta incompleta. Tente novamente." };
    console.error("[body-fat-ai]", e);
    if (e instanceof PaymentRequiredError) return { text: null, report: null, error: "Créditos de IA esgotados. Adicione créditos ao workspace." };
    if (e instanceof RateLimitError) return { text: null, report: null, error: "Muitas análises agora. Tente em alguns minutos." };
    if (e instanceof GatewayError) return { text: null, report: null, error: "A análise por IA falhou. Tente novamente." };
    return { text: null, report: null, error: "Erro inesperado na análise." };
  }
}

async function ask(content: Array<{ type: "input_text"; text: string } | { type: "input_image"; image_url: string; detail: "auto" }>, format?: typeof REPORT_FORMAT) {
  const stream = await streamResponse({
    model: "openai/gpt-6-astra",
    instructions: RULES,
    input: [{ role: "user", content }],
    ...(format ? { text: { format } } : {}),
  });
  let text = "";
  for await (const ev of stream) if (ev.type === "response.output_text.delta") text += ev.delta;
  return text.trim();
}
