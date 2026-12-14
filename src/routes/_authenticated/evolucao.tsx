import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Camera, ShieldCheck, Trash2, TrendingDown, TrendingUp, Info, Loader2, ImageOff, Sparkles } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/fit/AppShell";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  fetchAssessments, fetchProfile, updateProfile, createAssessment, deleteAssessment, uploadPhoto, signPhotos, bmi, latestDelta,
  type Assessment, type PhotoPose,
} from "@/lib/evolution";

export const Route = createFileRoute("/_authenticated/evolucao")({
  head: () => ({ meta: [
    { title: "Minha Evolução — FIT AI" },
    { name: "description", content: "Avaliações corporais, fotos e gráficos da sua evolução." },
  ] }),
  component: EvolucaoPage,
});

const metrics = [
  { key: "weight_kg", label: "Peso", unit: "kg" },
  { key: "body_fat_pct", label: "Gordura", unit: "%" },
  { key: "muscle_mass_kg", label: "Massa muscular", unit: "kg" },
  { key: "waist_cm", label: "Cintura", unit: "cm" },
  { key: "hip_cm", label: "Quadril", unit: "cm" },
  { key: "arm_cm", label: "Braço", unit: "cm" },
] as const;
type MetricKey = (typeof metrics)[number]["key"];
const poses: { key: PhotoPose; label: string; col: "photo_front" | "photo_side" | "photo_back" }[] = [
  { key: "front", label: "Frente", col: "photo_front" },
  { key: "side", label: "Lado", col: "photo_side" },
  { key: "back", label: "Costas", col: "photo_back" },
];
const fmtDate = (d: string) => new Date(d + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "2-digit" });
const fmt = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 1 });

function EvolucaoPage() {
  const qc = useQueryClient();
  const profileQ = useQuery({ queryKey: ["profile"], queryFn: fetchProfile });
  const listQ = useQuery({ queryKey: ["assessments"], queryFn: fetchAssessments });
  const [open, setOpen] = useState(false);
  const [metric, setMetric] = useState<MetricKey>("weight_kg");

  const list = listQ.data ?? [];
  const paths = useMemo(() => list.flatMap((a) => [a.photo_front, a.photo_side, a.photo_back]).filter((p): p is string => !!p), [list]);
  const photosQ = useQuery({ queryKey: ["photo-urls", paths], queryFn: () => signPhotos(paths), enabled: paths.length > 0, staleTime: 30 * 60 * 1000 });

  const del = useMutation({
    mutationFn: deleteAssessment,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["assessments"] }); toast.success("Avaliação excluída"); },
    onError: () => toast.error("Não foi possível excluir. Tente novamente."),
  });

  if (listQ.isPending || profileQ.isPending) {
    return <AppShell><PageHeader title="Minha Evolução" back /><div className="flex justify-center py-20"><Loader2 className="size-8 animate-spin text-primary" /></div></AppShell>;
  }
  if (listQ.isError || profileQ.isError) {
    return <AppShell><PageHeader title="Minha Evolução" back />
      <div className="rounded-2xl bg-surface p-6 text-center"><p className="font-medium">Não foi possível carregar seus dados.</p>
        <button onClick={() => { listQ.refetch(); profileQ.refetch(); }} className="mt-3 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Tentar novamente</button></div>
    </AppShell>;
  }

  const profile = profileQ.data;
  const height = profile?.height_cm ?? null;
  const w = latestDelta(list, "weight_kg");
  const imc = bmi(w.value, height);
  const chartData = list.filter((a) => typeof a[metric] === "number").map((a) => ({ date: fmtDate(a.assessed_on), value: a[metric] as number }));
  const m = metrics.find((x) => x.key === metric)!;

  return (
    <AppShell>
      <PageHeader title="Minha Evolução" back right={
        <button aria-label="Nova avaliação" onClick={() => setOpen(true)} className="flex size-10 items-center justify-center rounded-full bg-primary text-primary-foreground"><Plus className="size-5" /></button>
      } />

      <Link to="/body-fat" className="mb-4 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-2xl bg-primary-soft p-4">
        <Sparkles className="size-6 text-primary" />
        <span className="min-w-0"><span className="block font-semibold">Body Fat AI</span><span className="block text-xs text-muted-foreground">Percentual de gordura por fórmula, bioimpedância e análise visual</span></span>
      </Link>
      {list.length === 0 ? (
        <section className="rounded-3xl p-6 text-center text-primary-foreground" style={{ background: "var(--gradient-primary)" }}>
          <Camera className="mx-auto size-10 opacity-90" />
          <p className="mt-3 text-lg font-semibold">Registre sua primeira avaliação</p>
          <p className="mt-1 text-sm opacity-90">Peso, medidas e fotos. Seus gráficos aparecem aqui a partir dos seus registros.</p>
          <button onClick={() => setOpen(true)} className="mt-4 rounded-full bg-background px-5 py-2 text-sm font-semibold text-primary">Nova avaliação</button>
        </section>
      ) : (
        <>
          <section className="grid grid-cols-2 gap-3">
            {metrics.slice(0, 4).map((x) => {
              const d = latestDelta(list, x.key);
              return (
                <div key={x.key} className="rounded-2xl bg-surface p-4">
                  <p className="text-xs text-muted-foreground">{x.label}</p>
                  <p className="text-xl font-bold">{d.value != null ? `${fmt(d.value)} ${x.unit}` : "—"}</p>
                  {d.delta != null && d.delta !== 0 && (
                    <p className="mt-1 flex items-center gap-1 text-xs font-medium text-primary">
                      {d.delta < 0 ? <TrendingDown className="size-3.5" /> : <TrendingUp className="size-3.5" />}{d.delta > 0 ? "+" : ""}{fmt(d.delta)} {x.unit}
                    </p>
                  )}
                </div>
              );
            })}
          </section>

          <section className="mt-3 rounded-2xl bg-primary-soft p-4 text-sm">
            <p className="font-semibold">IMC: {imc != null ? fmt(imc) : "—"}</p>
            <p className="mt-1 flex gap-1.5 text-xs text-muted-foreground"><Info className="mt-0.5 size-3.5 shrink-0" />
              {height ? "O IMC não diferencia músculo de gordura; use-o só como referência geral." : "Informe sua altura na próxima avaliação para calcular o IMC."}</p>
          </section>

          <section className="mt-5 rounded-3xl bg-surface p-4">
            <div className="flex gap-2 overflow-x-auto pb-1">
              {metrics.map((x) => (
                <button key={x.key} onClick={() => setMetric(x.key)} className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium ${metric === x.key ? "bg-primary text-primary-foreground" : "bg-background"}`}>{x.label}</button>
              ))}
            </div>
            {chartData.length < 2 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">São necessárias ao menos 2 avaliações com {m.label.toLowerCase()} para mostrar o gráfico.</p>
            ) : (
              <div className="mt-3 h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ left: -20, right: 8, top: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                    <YAxis domain={["auto", "auto"]} tick={{ fontSize: 10 }} />
                    <Tooltip formatter={(v) => [`${fmt(Number(v))} ${m.unit}`, m.label]} />
                    <Line type="monotone" dataKey="value" stroke="var(--primary)" strokeWidth={3} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          <Compare list={list} urls={photosQ.data ?? {}} />

          <h2 className="mt-7 text-lg font-semibold">Linha do tempo</h2>
          <ol className="mt-3 space-y-3 border-l-2 border-primary-soft pl-4">
            {[...list].reverse().map((a) => (
              <li key={a.id} className="relative rounded-2xl bg-surface p-4">
                <span className="absolute -left-[23px] top-5 size-3 rounded-full bg-primary" />
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold">{fmtDate(a.assessed_on)}</p>
                    <p className="text-xs text-muted-foreground">
                      {[a.weight_kg != null && `${fmt(a.weight_kg)} kg`, a.body_fat_pct != null && `${fmt(a.body_fat_pct)}% gordura${a.body_fat_method ? ` (${a.body_fat_method})` : ""}`, a.waist_cm != null && `cintura ${fmt(a.waist_cm)} cm`].filter(Boolean).join(" • ") || "Sem medidas"}
                    </p>
                  </div>
                  <button aria-label="Excluir avaliação" onClick={() => { if (confirm("Excluir esta avaliação e as fotos dela?")) del.mutate(a); }} className="rounded-full p-2 text-muted-foreground hover:text-destructive"><Trash2 className="size-4" /></button>
                </div>
                {(a.photo_front || a.photo_side || a.photo_back) && (
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    {poses.map((p) => { const path = a[p.col]; const url = path ? photosQ.data?.[path] : undefined;
                      return <div key={p.key} className="aspect-[3/4] overflow-hidden rounded-xl bg-background">{url ? <img src={url} alt={`${p.label} — ${fmtDate(a.assessed_on)}`} className="size-full object-cover" loading="lazy" /> : null}</div>; })}
                  </div>
                )}
                {a.notes && <p className="mt-2 text-sm">{a.notes}</p>}
              </li>
            ))}
          </ol>
        </>
      )}

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="mx-auto max-h-[92vh] max-w-md overflow-y-auto rounded-t-3xl">
          <SheetHeader><SheetTitle>Nova avaliação</SheetTitle></SheetHeader>
          <NewAssessment consented={!!profile?.body_consent_at} defaultHeight={height} onDone={() => setOpen(false)} />
        </SheetContent>
      </Sheet>
    </AppShell>
  );
}

function Compare({ list, urls }: { list: Assessment[]; urls: Record<string, string> }) {
  const withPhotos = list.filter((a) => a.photo_front || a.photo_side || a.photo_back);
  const [pose, setPose] = useState<(typeof poses)[number]>(poses[0]!);
  const [aId, setA] = useState<string | undefined>();
  const [bId, setB] = useState<string | undefined>();
  if (withPhotos.length < 2) return null;
  const a = withPhotos.find((x) => x.id === aId) ?? withPhotos[0]!;
  const b = withPhotos.find((x) => x.id === bId) ?? withPhotos[withPhotos.length - 1]!;
  const side = (x: Assessment, set: (id: string) => void, val: string) => {
    const path = x[pose.col]; const url = path ? urls[path] : undefined;
    return (
      <div className="min-w-0">
        <select aria-label="Data da avaliação" value={val} onChange={(e) => set(e.target.value)} className="mb-2 w-full rounded-lg border border-border bg-background px-2 py-1.5 text-xs">
          {withPhotos.map((o) => <option key={o.id} value={o.id}>{fmtDate(o.assessed_on)}</option>)}
        </select>
        <div className="flex aspect-[3/4] items-center justify-center overflow-hidden rounded-xl bg-background">
          {url ? <img src={url} alt={`${pose.label} — ${fmtDate(x.assessed_on)}`} className="size-full object-cover" /> : <ImageOff className="size-6 text-muted-foreground" />}
        </div>
      </div>
    );
  };
  return (
    <section className="mt-5 rounded-3xl bg-surface p-4">
      <h2 className="font-semibold">Comparar fotos</h2>
      <div className="mt-2 grid grid-cols-3 gap-1 rounded-full bg-background p-1">
        {poses.map((p) => <button key={p.key} onClick={() => setPose(p)} className={`rounded-full py-1.5 text-xs font-medium ${p.key === pose.key ? "bg-primary text-primary-foreground" : ""}`}>{p.label}</button>)}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">{side(a, setA, a.id)}{side(b, setB, b.id)}</div>
    </section>
  );
}

function num(v: FormDataEntryValue | null) {
  const s = String(v ?? "").trim().replace(",", ".");
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function NewAssessment({ consented, defaultHeight, onDone }: { consented: boolean; defaultHeight: number | null; onDone: () => void }) {
  const qc = useQueryClient();
  const [consent, setConsent] = useState(consented);
  const [files, setFiles] = useState<Partial<Record<PhotoPose, File>>>({});
  const save = useMutation({
    mutationFn: async (fd: FormData) => {
      const hasPhotos = Object.keys(files).length > 0;
      if (hasPhotos && !consent) throw new Error("consent");
      if (hasPhotos && !consented) await updateProfile({ body_consent_at: new Date().toISOString() });
      const height = num(fd.get("height"));
      if (height && height !== defaultHeight) await updateProfile({ height_cm: height });
      const up: Partial<Record<PhotoPose, string>> = {};
      for (const p of poses) { const f = files[p.key]; if (f) up[p.key] = await uploadPhoto(f, p.key); }
      const fat = num(fd.get("fat"));
      await createAssessment({
        assessed_on: String(fd.get("date")),
        weight_kg: num(fd.get("weight")), body_fat_pct: fat, body_fat_method: fat ? String(fd.get("method") || "") || null : null,
        muscle_mass_kg: num(fd.get("muscle")), waist_cm: num(fd.get("waist")), hip_cm: num(fd.get("hip")),
        chest_cm: num(fd.get("chest")), arm_cm: num(fd.get("arm")), thigh_cm: num(fd.get("thigh")),
        notes: String(fd.get("notes") || "").trim() || null,
        photo_front: up.front ?? null, photo_side: up.side ?? null, photo_back: up.back ?? null,
      });
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["assessments"] }); qc.invalidateQueries({ queryKey: ["profile"] }); toast.success("Avaliação salva"); onDone(); },
    onError: (e) => toast.error(e instanceof Error && e.message === "consent" ? "Autorize o uso das fotos para enviá-las." : "Não foi possível salvar. Seus dados continuam no formulário."),
  });
  const field = "w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm";
  const today = new Date().toISOString().slice(0, 10);
  return (
    <form className="space-y-4 px-4 pb-6" onSubmit={(e) => { e.preventDefault(); save.mutate(new FormData(e.currentTarget)); }}>
      <div className="grid grid-cols-2 gap-3">
        <label className="text-xs font-medium">Data<input name="date" type="date" required defaultValue={today} max={today} className={field} /></label>
        <label className="text-xs font-medium">Altura (cm)<input name="height" inputMode="decimal" defaultValue={defaultHeight ?? ""} className={field} /></label>
        <label className="text-xs font-medium">Peso (kg)<input name="weight" inputMode="decimal" className={field} /></label>
        <label className="text-xs font-medium">Massa muscular (kg)<input name="muscle" inputMode="decimal" className={field} /></label>
        <label className="text-xs font-medium">Gordura (%)<input name="fat" inputMode="decimal" className={field} /></label>
        <label className="text-xs font-medium">Método da gordura
          <select name="method" className={field} defaultValue=""><option value="">—</option><option>Bioimpedância</option><option>Dobras cutâneas</option><option>DEXA</option><option>Outro</option></select></label>
        <label className="text-xs font-medium">Cintura (cm)<input name="waist" inputMode="decimal" className={field} /></label>
        <label className="text-xs font-medium">Quadril (cm)<input name="hip" inputMode="decimal" className={field} /></label>
        <label className="text-xs font-medium">Peito (cm)<input name="chest" inputMode="decimal" className={field} /></label>
        <label className="text-xs font-medium">Braço (cm)<input name="arm" inputMode="decimal" className={field} /></label>
        <label className="text-xs font-medium">Coxa (cm)<input name="thigh" inputMode="decimal" className={field} /></label>
      </div>
      <p className="text-xs text-muted-foreground">Preencha só o que foi medido. % de gordura e massa muscular devem vir de um método de avaliação, não de estimativa por foto.</p>

      <div className="rounded-2xl bg-surface p-4">
        <p className="flex items-center gap-2 text-sm font-semibold"><Camera className="size-4 text-primary" /> Fotos (opcional)</p>
        <p className="mt-1 text-xs text-muted-foreground">Mesmo local, boa luz, roupa justa, câmera na altura do peito e corpo inteiro no quadro.</p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {poses.map((p) => (
            <label key={p.key} className="flex aspect-[3/4] cursor-pointer flex-col items-center justify-center gap-1 overflow-hidden rounded-xl border-2 border-dashed border-border bg-background text-xs font-medium">
              {files[p.key] ? <img src={URL.createObjectURL(files[p.key]!)} alt={p.label} className="size-full object-cover" /> : <><Camera className="size-5 text-muted-foreground" />{p.label}</>}
              <input type="file" accept="image/*" capture="environment" className="sr-only" aria-label={`Foto ${p.label}`}
                onChange={(e) => { const f = e.target.files?.[0]; if (f) setFiles((s) => ({ ...s, [p.key]: f })); }} />
            </label>
          ))}
        </div>
        {!consented && (
          <label className="mt-3 flex items-start gap-2 text-xs">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5" />
            <span><ShieldCheck className="mr-1 inline size-3.5 text-primary" />Autorizo guardar minhas fotos corporais em área privada para acompanhar minha evolução. Posso excluí-las a qualquer momento.</span>
          </label>
        )}
      </div>

      <label className="block text-xs font-medium">Observações<textarea name="notes" rows={2} className={field} /></label>
      <button type="submit" disabled={save.isPending} className="flex w-full items-center justify-center gap-2 rounded-full bg-primary py-3 font-semibold text-primary-foreground disabled:opacity-60">
        {save.isPending && <Loader2 className="size-4 animate-spin" />} Salvar avaliação
      </button>
    </form>
  );
}
