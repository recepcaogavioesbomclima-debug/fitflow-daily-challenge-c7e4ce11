import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Calculator, Camera, Gauge, Info, Loader2, Plus, ShieldCheck, Sparkles, Trash2 } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/fit/AppShell";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { fetchProfile, updateProfile, uploadPhoto, signPhotos, type PhotoPose } from "@/lib/evolution";
import {
  fetchBodyFat, createBodyFat, deleteBodyFat, navyBodyFat, navyMissing, bodyMasses, ageFrom,
  KIND_LABEL, NAVY_MARGIN, type BodyFatRecord, type Sex,
} from "@/lib/bodyfat";
import { analyzeBodyFat } from "@/lib/bodyfat-ai.functions";

export const Route = createFileRoute("/_authenticated/body-fat")({
  head: () => ({ meta: [
    { title: "Body Fat AI — FIT AI" },
    { name: "description", content: "Estimativa de percentual de gordura por fórmula, registro de bioimpedância e análise visual por IA." },
  ] }),
  component: BodyFatPage,
});

type Kind = keyof typeof KIND_LABEL;
const fmtDate = (d: string) => new Date(d + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "2-digit" });
const fmt = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
const field = "w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm";
function num(s: string) { const t = s.trim().replace(",", "."); if (!t) return null; const n = Number(t); return Number.isFinite(n) && n > 0 ? n : null; }

function BodyFatPage() {
  const qc = useQueryClient();
  const profileQ = useQuery({ queryKey: ["profile"], queryFn: fetchProfile });
  const listQ = useQuery({ queryKey: ["body-fat"], queryFn: fetchBodyFat });
  const [open, setOpen] = useState<Kind | null>(null);
  const [series, setSeries] = useState<"formula" | "bioimpedance">("formula");
  const runAI = useServerFn(analyzeBodyFat);
  const trend = useMutation({ mutationFn: () => runAI({ data: { mode: "trend", photos: [] } }) });
  const list = listQ.data ?? [];
  const paths = useMemo(() => list.flatMap((r) => [r.photo_front, r.photo_side, r.photo_back]).filter((p): p is string => !!p), [list]);
  const photosQ = useQuery({ queryKey: ["photo-urls", paths], queryFn: () => signPhotos(paths), enabled: paths.length > 0, staleTime: 30 * 60 * 1000 });
  const del = useMutation({
    mutationFn: deleteBodyFat,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["body-fat"] }); toast.success("Registro excluído"); },
    onError: () => toast.error("Não foi possível excluir."),
  });

  if (listQ.isPending || profileQ.isPending) return <AppShell><PageHeader title="Body Fat AI" back /><div className="flex justify-center py-20"><Loader2 className="size-8 animate-spin text-primary" /></div></AppShell>;
  if (listQ.isError || profileQ.isError) return <AppShell><PageHeader title="Body Fat AI" back />
    <div className="rounded-2xl bg-surface p-6 text-center"><p className="font-medium">Não foi possível carregar seus dados.</p>
      <button onClick={() => { listQ.refetch(); profileQ.refetch(); }} className="mt-3 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Tentar novamente</button></div></AppShell>;

  const profile = profileQ.data;
  const latest = (k: Kind) => [...list].reverse().find((r) => r.kind === k);
  const chart = list.filter((r) => r.kind === series && r.body_fat_pct != null).map((r) => ({ date: fmtDate(r.assessed_on), value: r.body_fat_pct! }));
  const numeric = list.filter((r) => r.kind !== "visual").length;

  return (
    <AppShell>
      <PageHeader title="Body Fat AI" back />
      <section className="rounded-3xl p-5 text-primary-foreground" style={{ background: "var(--gradient-primary)" }}>
        <p className="flex items-center gap-2 text-sm font-semibold"><Sparkles className="size-4" /> Composição corporal</p>
        <p className="mt-1 text-xs opacity-90">Três tipos de resultado, sempre separados: fórmula, bioimpedância e análise visual. Eles não são medições equivalentes.</p>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {([["formula", Calculator, "Calcular"], ["bioimpedance", Gauge, "Bioimpedância"], ["visual", Camera, "Fotos + IA"]] as const).map(([k, Icon, l]) => (
            <button key={k} onClick={() => setOpen(k)} className="flex flex-col items-center gap-1 rounded-2xl bg-background/95 px-2 py-3 text-xs font-semibold text-primary"><Icon className="size-5" />{l}</button>
          ))}
        </div>
      </section>

      {list.length === 0 ? (
        <p className="mt-6 rounded-2xl bg-surface p-6 text-center text-sm text-muted-foreground">Nenhuma avaliação ainda. Escolha uma opção acima para começar.</p>
      ) : (
        <>
          <section className="mt-5 space-y-3">
            {(["formula", "bioimpedance"] as const).map((k) => { const r = latest(k); if (!r) return null; return <ResultCard key={k} r={r} />; })}
          </section>

          <section className="mt-5 rounded-3xl bg-surface p-4">
            <div className="grid grid-cols-2 gap-1 rounded-full bg-background p-1">
              {(["formula", "bioimpedance"] as const).map((k) => <button key={k} onClick={() => setSeries(k)} className={`rounded-full py-1.5 text-xs font-medium ${series === k ? "bg-primary text-primary-foreground" : ""}`}>{k === "formula" ? "Fórmula" : "Bioimpedância"}</button>)}
            </div>
            {chart.length < 2 ? <p className="py-10 text-center text-sm text-muted-foreground">São necessários ao menos 2 registros deste tipo para o gráfico.</p> : (
              <div className="mt-3 h-48"><ResponsiveContainer width="100%" height="100%">
                <LineChart data={chart} margin={{ left: -20, right: 8, top: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" /><XAxis dataKey="date" tick={{ fontSize: 10 }} /><YAxis domain={["auto", "auto"]} tick={{ fontSize: 10 }} />
                  <Tooltip formatter={(v) => [`${fmt(Number(v))}%`, "Gordura"]} /><Line type="monotone" dataKey="value" stroke="var(--primary)" strokeWidth={3} dot={{ r: 4 }} />
                </LineChart></ResponsiveContainer></div>
            )}
          </section>

          <section className="mt-5 rounded-3xl bg-primary-soft p-4">
            <p className="flex items-center gap-2 text-sm font-semibold"><Sparkles className="size-4 text-primary" /> Interpretação da evolução</p>
            {numeric < 2 ? <p className="mt-2 text-xs text-muted-foreground">Disponível a partir de 2 avaliações por fórmula ou bioimpedância.</p> : (
              <>
                {trend.data?.text && <p className="mt-2 whitespace-pre-line text-sm">{trend.data.text}</p>}
                {trend.data?.error && <p className="mt-2 text-sm text-destructive">{trend.data.error}</p>}
                {trend.isError && <p className="mt-2 text-sm text-destructive">Não foi possível gerar a análise. Tente novamente.</p>}
                <button onClick={() => trend.mutate()} disabled={trend.isPending} className="mt-3 flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-60">
                  {trend.isPending && <Loader2 className="size-3.5 animate-spin" />}{trend.data ? "Gerar de novo" : "Interpretar com IA"}</button>
              </>
            )}
          </section>

          <h2 className="mt-7 text-lg font-semibold">Histórico</h2>
          <ol className="mt-3 space-y-3">
            {[...list].reverse().map((r) => (
              <li key={r.id} className="rounded-2xl bg-surface p-4">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-primary">{KIND_LABEL[r.kind as Kind]}</p>
                    <p className="font-semibold">{fmtDate(r.assessed_on)}{r.body_fat_pct != null && ` • ${fmt(r.body_fat_pct)}%`}</p>
                    <p className="text-xs text-muted-foreground">{r.method}</p>
                  </div>
                  <button aria-label="Excluir registro" onClick={() => { if (confirm("Excluir este registro?")) del.mutate(r); }} className="rounded-full p-2 text-muted-foreground hover:text-destructive"><Trash2 className="size-4" /></button>
                </div>
                {r.kind === "visual" && (
                  <div className="mt-3 grid grid-cols-3 gap-2">{[r.photo_front, r.photo_side, r.photo_back].map((p, i) => { const u = p ? photosQ.data?.[p] : undefined;
                    return <div key={i} className="aspect-[3/4] overflow-hidden rounded-xl bg-background">{u && <img src={u} alt="Foto da avaliação" className="size-full object-cover" loading="lazy" />}</div>; })}</div>
                )}
                {r.ai_analysis && <p className="mt-2 whitespace-pre-line text-sm">{r.ai_analysis}</p>}
                {r.notes && <p className="mt-2 text-xs text-muted-foreground">Obs.: {r.notes}</p>}
              </li>
            ))}
          </ol>
        </>
      )}

      <Sheet open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <SheetContent side="bottom" className="mx-auto max-h-[92vh] max-w-md overflow-y-auto rounded-t-3xl">
          <SheetHeader><SheetTitle>{open ? KIND_LABEL[open] : ""}</SheetTitle></SheetHeader>
          {open === "formula" && <FormulaForm profile={profile} onDone={() => setOpen(null)} />}
          {open === "bioimpedance" && <BioForm onDone={() => setOpen(null)} />}
          {open === "visual" && <VisualForm consented={!!profile?.body_consent_at} onDone={() => setOpen(null)} />}
        </SheetContent>
      </Sheet>
    </AppShell>
  );
}

function ResultCard({ r }: { r: BodyFatRecord }) {
  return (
    <div className="rounded-2xl bg-surface p-4">
      <p className="text-xs font-semibold text-primary">{KIND_LABEL[r.kind as Kind]} • {fmtDate(r.assessed_on)}</p>
      <p className="mt-1 text-3xl font-bold">{fmt(r.body_fat_pct!)}%</p>
      <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
        <div className="rounded-xl bg-background p-2"><p className="text-muted-foreground">Peso</p><p className="font-semibold">{r.weight_kg != null ? `${fmt(r.weight_kg)} kg` : "—"}</p></div>
        <div className="rounded-xl bg-background p-2"><p className="text-muted-foreground">Massa gorda</p><p className="font-semibold">{r.fat_mass_kg != null ? `${fmt(r.fat_mass_kg)} kg` : "—"}</p></div>
        <div className="rounded-xl bg-background p-2"><p className="text-muted-foreground">Massa magra</p><p className="font-semibold">{r.lean_mass_kg != null ? `${fmt(r.lean_mass_kg)} kg` : "—"}</p></div>
      </div>
      <p className="mt-3 text-xs"><span className="font-medium">Método:</span> {r.method}</p>
      {r.kind === "formula" && <p className="text-xs text-muted-foreground">Dados: altura {r.height_cm} cm, pescoço {r.neck_cm} cm, cintura {r.waist_cm} cm{r.hip_cm ? `, quadril ${r.hip_cm} cm` : ""}{r.sex ? `, ${r.sex === "male" ? "masculino" : "feminino"}` : ""}{r.age_years ? `, ${r.age_years} anos` : ""}</p>}
      {r.reliability && <p className="mt-2 flex gap-1.5 text-xs text-muted-foreground"><Info className="mt-0.5 size-3.5 shrink-0" />{r.reliability}</p>}
    </div>
  );
}

function useSaved(onDone: () => void, msg = "Avaliação salva") {
  const qc = useQueryClient();
  return () => { qc.invalidateQueries({ queryKey: ["body-fat"] }); qc.invalidateQueries({ queryKey: ["profile"] }); toast.success(msg); onDone(); };
}

function FormulaForm({ profile, onDone }: { profile: Awaited<ReturnType<typeof fetchProfile>>; onDone: () => void }) {
  const today = new Date().toISOString().slice(0, 10);
  const [v, setV] = useState({ date: today, sex: (profile?.sex as Sex | null) ?? null, birth: profile?.birth_date ?? "", height: profile?.height_cm?.toString() ?? "", weight: "", neck: "", waist: "", hip: "" });
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV((s) => ({ ...s, [k]: e.target.value }));
  const input = { sex: v.sex, heightCm: num(v.height), neckCm: num(v.neck), waistCm: num(v.waist), hipCm: num(v.hip) };
  const missing = navyMissing(input);
  const pct = navyBodyFat(input);
  const weight = num(v.weight);
  const masses = bodyMasses(weight, pct);
  const done = useSaved(onDone);
  const save = useMutation({
    mutationFn: async () => {
      if (pct == null) throw new Error("incomplete");
      const patch: Parameters<typeof updateProfile>[0] = {};
      if (v.sex !== profile?.sex) patch.sex = v.sex!;
      if ((v.birth || null) !== (profile?.birth_date ?? null)) patch.birth_date = v.birth || null;
      if (input.heightCm !== profile?.height_cm) patch.height_cm = input.heightCm;
      if (Object.keys(patch).length) await updateProfile(patch);
      await createBodyFat({
        assessed_on: v.date, kind: "formula", method: "US Navy (circunferências, Hodgdon & Beckett)",
        sex: v.sex, age_years: ageFrom(v.birth || null, new Date(v.date + "T12:00:00")), weight_kg: weight, height_cm: input.heightCm,
        neck_cm: input.neckCm, waist_cm: input.waistCm, hip_cm: v.sex === "female" ? input.hipCm : null,
        body_fat_pct: pct, fat_mass_kg: masses?.fat ?? null, lean_mass_kg: masses?.lean ?? null,
        reliability: `Estimativa por fórmula, não é medição direta. ${NAVY_MARGIN} A precisão depende de medir com fita no lugar certo.`,
      });
    },
    onSuccess: done,
    onError: () => toast.error("Não foi possível salvar. Seus dados continuam no formulário."),
  });
  return (
    <form className="space-y-4 px-4 pb-6" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
      <div className="grid grid-cols-2 gap-1 rounded-full bg-surface p-1">
        {(["male", "female"] as const).map((s) => <button type="button" key={s} onClick={() => setV((x) => ({ ...x, sex: s }))} className={`rounded-full py-2 text-xs font-medium ${v.sex === s ? "bg-primary text-primary-foreground" : ""}`}>{s === "male" ? "Masculino" : "Feminino"}</button>)}
      </div>
      <p className="-mt-2 text-xs text-muted-foreground">Sexo biológico: a fórmula usa equações diferentes.</p>
      <div className="grid grid-cols-2 gap-3">
        <label className="text-xs font-medium">Data<input type="date" required value={v.date} max={today} onChange={set("date")} className={field} /></label>
        <label className="text-xs font-medium">Nascimento<input type="date" value={v.birth} max={today} onChange={set("birth")} className={field} /></label>
        <label className="text-xs font-medium">Altura (cm)<input inputMode="decimal" value={v.height} onChange={set("height")} className={field} /></label>
        <label className="text-xs font-medium">Peso (kg)<input inputMode="decimal" value={v.weight} onChange={set("weight")} className={field} /></label>
        <label className="text-xs font-medium">Pescoço (cm)<input inputMode="decimal" value={v.neck} onChange={set("neck")} className={field} /></label>
        <label className="text-xs font-medium">Cintura (cm)<input inputMode="decimal" value={v.waist} onChange={set("waist")} className={field} /></label>
        {v.sex === "female" && <label className="text-xs font-medium">Quadril (cm)<input inputMode="decimal" value={v.hip} onChange={set("hip")} className={field} /></label>}
      </div>
      <p className="text-xs text-muted-foreground">Pescoço logo abaixo do pomo de adão; cintura na altura do umbigo (homens) ou na parte mais fina (mulheres); quadril na parte mais larga.</p>
      <div className="rounded-2xl bg-primary-soft p-4 text-sm">
        {missing.length ? <p>Faltam: <span className="font-semibold">{missing.join(", ")}</span>.</p>
          : pct == null ? <p>As medidas informadas não formam um resultado válido. Confira os valores.</p>
          : <><p className="text-2xl font-bold">{fmt(pct)}%</p>
              <p className="text-xs">{masses ? `Massa gorda ${fmt(masses.fat)} kg • massa magra ${fmt(masses.lean)} kg` : "Informe o peso para calcular massa gorda e magra."}</p>
              <p className="mt-2 text-xs text-muted-foreground">{NAVY_MARGIN}</p></>}
      </div>
      <p className="text-xs text-muted-foreground">Dobras cutâneas exigem profissional habilitado e ficarão no painel do personal.</p>
      <button type="submit" disabled={pct == null || save.isPending} className="flex w-full items-center justify-center gap-2 rounded-full bg-primary py-3 font-semibold text-primary-foreground disabled:opacity-50">
        {save.isPending && <Loader2 className="size-4 animate-spin" />} Salvar resultado</button>
    </form>
  );
}

function BioForm({ onDone }: { onDone: () => void }) {
  const today = new Date().toISOString().slice(0, 10);
  const done = useSaved(onDone);
  const save = useMutation({
    mutationFn: async (fd: FormData) => {
      const g = (k: string) => String(fd.get(k) ?? "");
      const pct = num(g("pct")); const weight = num(g("weight"));
      if (pct == null || pct > 70) throw new Error("pct");
      const m = bodyMasses(weight, pct);
      await createBodyFat({
        assessed_on: g("date"), kind: "bioimpedance", method: "Bioimpedância (valor informado)", device: g("device").trim() || null,
        weight_kg: weight, body_fat_pct: pct, fat_mass_kg: m?.fat ?? null, lean_mass_kg: m?.lean ?? null,
        reliability: "Valor informado pelo aparelho. Hidratação, refeições e treino recente alteram o resultado; compare só medições do mesmo aparelho e nas mesmas condições.",
        notes: g("notes").trim() || null,
      });
    },
    onSuccess: done,
    onError: (e) => toast.error(e instanceof Error && e.message === "pct" ? "Informe um percentual válido." : "Não foi possível salvar."),
  });
  return (
    <form className="space-y-4 px-4 pb-6" onSubmit={(e) => { e.preventDefault(); save.mutate(new FormData(e.currentTarget)); }}>
      <div className="grid grid-cols-2 gap-3">
        <label className="text-xs font-medium">Data<input name="date" type="date" required defaultValue={today} max={today} className={field} /></label>
        <label className="text-xs font-medium">Gordura (%)<input name="pct" required inputMode="decimal" className={field} /></label>
        <label className="text-xs font-medium">Peso (kg)<input name="weight" inputMode="decimal" className={field} /></label>
        <label className="text-xs font-medium">Aparelho<input name="device" placeholder="Ex.: InBody 270" className={field} /></label>
      </div>
      <label className="block text-xs font-medium">Observações<textarea name="notes" rows={2} className={field} /></label>
      <button type="submit" disabled={save.isPending} className="flex w-full items-center justify-center gap-2 rounded-full bg-primary py-3 font-semibold text-primary-foreground disabled:opacity-60">
        {save.isPending && <Loader2 className="size-4 animate-spin" />} Salvar</button>
    </form>
  );
}

const poses: { key: PhotoPose; label: string }[] = [{ key: "front", label: "Frente" }, { key: "side", label: "Lado" }, { key: "back", label: "Costas" }];

function VisualForm({ consented, onDone }: { consented: boolean; onDone: () => void }) {
  const [files, setFiles] = useState<Partial<Record<PhotoPose, File>>>({});
  const [store, setStore] = useState(consented);
  const [aiOk, setAiOk] = useState(false);
  const runAI = useServerFn(analyzeBodyFat);
  const done = useSaved(onDone, "Análise visual salva");
  const save = useMutation({
    mutationFn: async () => {
      if (!store || !aiOk) throw new Error("consent");
      if (!consented) await updateProfile({ body_consent_at: new Date().toISOString() });
      const up: Partial<Record<PhotoPose, string>> = {};
      for (const p of poses) { const f = files[p.key]; if (f) up[p.key] = await uploadPhoto(f, p.key); }
      const res = await runAI({ data: { mode: "visual", photos: Object.values(up) } });
      if (!res.text) throw new Error(res.error ?? "ai");
      await createBodyFat({
        kind: "visual", method: "Análise visual qualitativa por IA (sem percentual)", ai_analysis: res.text,
        photo_front: up.front ?? null, photo_side: up.side ?? null, photo_back: up.back ?? null,
        reliability: "Fotos comuns não medem gordura corporal; esta é apenas uma descrição visual.",
      });
    },
    onSuccess: done,
    onError: (e) => toast.error(e instanceof Error && e.message === "consent" ? "Marque as duas autorizações." : e instanceof Error && e.message !== "ai" ? e.message : "A análise falhou. Tente novamente."),
  });
  const n = Object.keys(files).length;
  return (
    <div className="space-y-4 px-4 pb-6">
      <p className="text-xs text-muted-foreground">A IA descreve o que é visível. Ela não calcula percentual de gordura por foto.</p>
      <div className="grid grid-cols-3 gap-2">
        {poses.map((p) => (
          <label key={p.key} className="flex aspect-[3/4] cursor-pointer flex-col items-center justify-center gap-1 overflow-hidden rounded-xl border-2 border-dashed border-border bg-background text-xs font-medium">
            {files[p.key] ? <img src={URL.createObjectURL(files[p.key]!)} alt={p.label} className="size-full object-cover" /> : <><Camera className="size-5 text-muted-foreground" />{p.label}</>}
            <input type="file" accept="image/*" capture="environment" className="sr-only" aria-label={`Foto ${p.label}`} onChange={(e) => { const f = e.target.files?.[0]; if (f) setFiles((s) => ({ ...s, [p.key]: f })); }} />
          </label>
        ))}
      </div>
      {!consented && <label className="flex items-start gap-2 text-xs"><input type="checkbox" checked={store} onChange={(e) => setStore(e.target.checked)} className="mt-0.5" />
        <span><ShieldCheck className="mr-1 inline size-3.5 text-primary" />Autorizo guardar minhas fotos corporais em área privada. Posso excluí-las quando quiser.</span></label>}
      <label className="flex items-start gap-2 text-xs"><input type="checkbox" checked={aiOk} onChange={(e) => setAiOk(e.target.checked)} className="mt-0.5" />
        <span><ShieldCheck className="mr-1 inline size-3.5 text-primary" />Autorizo enviar estas fotos para análise por inteligência artificial, só para gerar esta descrição.</span></label>
      <button onClick={() => save.mutate()} disabled={n === 0 || save.isPending} className="flex w-full items-center justify-center gap-2 rounded-full bg-primary py-3 font-semibold text-primary-foreground disabled:opacity-50">
        {save.isPending ? <><Loader2 className="size-4 animate-spin" /> Analisando…</> : <><Plus className="size-4" /> Analisar e salvar</>}</button>
    </div>
  );
}
