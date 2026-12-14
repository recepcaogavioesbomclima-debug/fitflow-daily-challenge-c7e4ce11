import { streamResponse, GatewayError, PaymentRequiredError, RateLimitError } from "@lovable.dev/ai-gateway";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

const RULES = `Você é o assistente Body Fat AI do app FIT AI. Responda em português do Brasil, em texto simples, curto (até 180 palavras), com tópicos.
Regras obrigatórias:
- Nunca estime, invente ou sugira um percentual de gordura a partir de fotos.
- Não diagnostique doenças, não prometa resultados, não prescreva tratamentos ou dietas.
- Não classifique a pessoa como saudável ou não saudável.
- Nunca trate percentual de fórmula, de bioimpedância e análise visual como medições equivalentes; compare cada tipo só com ele mesmo.
- Termine recomendando acompanhamento com personal ou nutricionista.`;

type Input = { mode: "visual" | "trend"; photos: string[] };

export async function runBodyFatAI(sb: SupabaseClient<Database>, userId: string, input: Input) {
  try {
    if (input.mode === "visual") {
      const own = input.photos.filter((p) => p.startsWith(`${userId}/`));
      if (!own.length) return { text: null, error: "Envie ao menos uma foto." };
      const { data: signed, error } = await sb.storage.from("body-photos").createSignedUrls(own, 600);
      if (error || !signed?.length) return { text: null, error: "Não foi possível ler as fotos." };
      const images = signed.filter((s) => s.signedUrl).map((s) => ({ type: "input_image" as const, image_url: s.signedUrl!, detail: "auto" as const }));
      return { text: await ask([
        { type: "input_text" as const, text: "Faça uma análise visual QUALITATIVA destas fotos corporais (frente, lado, costas): distribuição aparente de gordura subcutânea, definição muscular aparente, contornos e proporções observáveis. Avise que fotos comuns não medem percentual de gordura e que luz, postura e ângulo alteram a impressão. Se as imagens não forem de um corpo, diga isso e pare." },
        ...images,
      ]), error: null };
    }
    const { data: rows, error } = await sb.from("body_fat_records")
      .select("assessed_on,kind,method,weight_kg,body_fat_pct,fat_mass_kg,lean_mass_kg,waist_cm,neck_cm,hip_cm")
      .eq("user_id", userId).neq("kind", "visual").order("assessed_on").limit(60);
    if (error) return { text: null, error: "Não foi possível ler seu histórico." };
    if (!rows || rows.length < 2) return { text: null, error: "São necessárias pelo menos 2 avaliações para interpretar a evolução." };
    return { text: await ask([{ type: "input_text" as const, text: `Interprete a evolução da composição corporal destes registros reais (JSON). Explique mudanças de peso, medidas e percentual, separadas por tipo de método, e tendências. Dados:\n${JSON.stringify(rows)}` }]), error: null };
  } catch (e) {
    console.error("[body-fat-ai]", e);
    if (e instanceof PaymentRequiredError) return { text: null, error: "Créditos de IA esgotados. Adicione créditos ao workspace." };
    if (e instanceof RateLimitError) return { text: null, error: "Muitas análises agora. Tente em alguns minutos." };
    if (e instanceof GatewayError) return { text: null, error: "A análise por IA falhou. Tente novamente." };
    return { text: null, error: "Erro inesperado na análise." };
  }
}

async function ask(content: Array<{ type: "input_text"; text: string } | { type: "input_image"; image_url: string; detail: "auto" }>) {
  const stream = await streamResponse({
    model: "openai/gpt-6-astra",
    instructions: RULES,
    input: [{ role: "user", content }],
  });
  let text = "";
  for await (const ev of stream) if (ev.type === "response.output_text.delta") text += ev.delta;
  return text.trim();
}
