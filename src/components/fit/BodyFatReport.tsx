import { useState } from "react";
import { Activity, BarChart3, Dumbbell, Expand, Flame, Info, Scale, ShieldAlert, Sparkles, Star, TrendingUp, Layers } from "lucide-react";
import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { KIND_LABEL, LEVEL_PCT, VISUAL_BANDS, VISUAL_WARNING, visualBandIndex, type BodyFatRecord, type Confidence as ConfLevel, type Level, type VisualReport } from "@/lib/bodyfat";

const fmtDate = (d: string) => new Date(d + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
const fmt = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
export const reportOf = (r: BodyFatRecord) => (r.ai_report as VisualReport | null) ?? null;

/** Ring gauge; value 0..max. Purely shows a real number. */
function Ring({ value, max = 50, size = 168, label, dashed }: { value: number; max?: number; size?: number; label: string; dashed?: boolean }) {
  const r = (size - 18) / 2, c = 2 * Math.PI * r, p = Math.min(value / max, 1);
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeOpacity={0.2} strokeWidth={14} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth={14} strokeLinecap="round"
          strokeDasharray={dashed ? "6 8" : `${c * p} ${c}`} className="transition-[stroke-dasharray] duration-1000 ease-out" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-4xl font-extrabold tracking-tight">{label}</span>
        <span className="text-[11px] uppercase tracking-widest opacity-80">gordura</span>
      </div>
    </div>
  );
}

const CONF = { formula: { label: "Confiança moderada", bars: 2 }, bioimpedance: { label: "Confiança moderada", bars: 2 }, visual: { label: "Baixa confiança", bars: 1 } } as const;
const VCONF: Record<ConfLevel, { label: string; bars: number }> = { baixo: { label: "Confiança baixa", bars: 1 }, moderado: { label: "Confiança moderada", bars: 2 }, alto: { label: "Confiança alta", bars: 3 } };
function Confidence({ kind, level }: { kind: keyof typeof CONF; level?: ConfLevel | undefined }) {
  const c = level ? VCONF[level] : CONF[kind];
  return <span className="inline-flex items-center gap-1.5 text-xs">{[1, 2, 3].map((i) => <span key={i} className={`h-2.5 w-1.5 rounded-full ${i <= c.bars ? "bg-current" : "bg-current opacity-25"}`} />)}{c.label}</span>;
}

export function HeroCard({ measured, visual, onMeasure }: { measured: BodyFatRecord | undefined; visual: BodyFatRecord | undefined; onMeasure: () => void }) {
  const vrep = visual ? reportOf(visual) : null;
  const range = visual?.visual_range_low != null && visual.visual_range_high != null ? { low: visual.visual_range_low, high: visual.visual_range_high } : null;
  return (
    <section className="animate-in fade-in slide-in-from-bottom-2 rounded-[2rem] p-5 text-primary-foreground shadow-xl duration-500" style={{ background: "var(--gradient-primary)" }}>
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] opacity-90">Seu percentual de gordura corporal</p>
      {measured ? (
        <div className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4">
          <Ring value={measured.body_fat_pct!} label={`${fmt(measured.body_fat_pct!)}%`} size={140} />
          <div className="min-w-0 space-y-2 text-sm">
            <p className="font-semibold leading-tight">{KIND_LABEL[measured.kind as "formula"]}</p>
            <p className="text-xs opacity-90">{measured.method}</p>
            {measured.kind === "formula" && <p className="text-xs opacity-90">Faixa provável: {fmt(Math.max(measured.body_fat_pct! - 3.5, 2))}–{fmt(measured.body_fat_pct! + 3.5)}%</p>}
            <Confidence kind={measured.kind as "formula"} />
            <p className="text-xs opacity-80">{fmtDate(measured.assessed_on)}</p>
          </div>
        </div>
      ) : range ? (
        <div className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4">
          <Ring value={0} dashed label={`${fmt(range.low)}–${fmt(range.high)}%`} size={140} />
          <div className="min-w-0 space-y-2 text-sm">
            <p className="inline-flex items-center gap-1 rounded-full bg-background/20 px-2 py-0.5 text-[11px] font-bold uppercase"><ShieldAlert className="size-3.5" /> Não validada</p>
            {vrep?.central != null && <p className="font-semibold leading-tight">Estimativa central: aprox. {fmt(vrep.central)}%</p>}
            <p className="text-xs opacity-90">Suposição pela análise visual das fotos. Não é uma medição.</p>
            <Confidence kind="visual" level={vrep?.confidence} />
            <p className="text-xs opacity-80">{fmtDate(visual!.assessed_on)}</p>
          </div>
        </div>
      ) : (
        <div className="mt-3 text-sm">
          <p className="opacity-90">Ainda não há dados suficientes para estimar seu percentual.</p>
          <button onClick={onMeasure} className="mt-3 rounded-full bg-background px-4 py-2 text-xs font-semibold text-primary">Informar medidas</button>
        </div>
      )}
      {measured && range && <p className="mt-4 rounded-xl bg-background/15 px-3 py-2 text-[11px]">Análise visual (não validada): {fmt(range.low)}–{fmt(range.high)}%. Não comparável com o valor acima.</p>}
    </section>
  );
}

export function MassCards({ r }: { r: BodyFatRecord }) {
  const items = [
    { icon: Scale, label: "Peso", v: r.weight_kg },
    { icon: Flame, label: "Massa gorda", v: r.fat_mass_kg },
    { icon: Dumbbell, label: "Massa livre de gordura", v: r.lean_mass_kg },
  ];
  const share = r.weight_kg && r.fat_mass_kg != null ? (r.fat_mass_kg / r.weight_kg) * 100 : null;
  return (
    <section className="mt-4 rounded-3xl bg-surface p-4">
      <div className="grid grid-cols-3 gap-2">
        {items.map(({ icon: Icon, label, v }) => (
          <div key={label} className="rounded-2xl bg-background p-3">
            <Icon className="size-4 text-primary" />
            <p className="mt-2 text-lg font-bold">{v != null ? fmt(v) : "—"}<span className="text-xs font-medium text-muted-foreground"> kg</span></p>
            <p className="text-[11px] leading-tight text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>
      {share != null ? (
        <div className="mt-3">
          <div className="flex h-3 overflow-hidden rounded-full bg-primary-soft"><div className="rounded-full bg-primary transition-all duration-1000" style={{ width: `${share}%` }} /></div>
          <p className="mt-1.5 flex justify-between text-[11px] text-muted-foreground"><span>Gordura {fmt(share)}%</span><span>Livre de gordura {fmt(100 - share)}%</span></p>
        </div>
      ) : <p className="mt-3 text-xs text-muted-foreground">Informe o peso na avaliação para ver massa gorda e massa livre de gordura.</p>}
      {r.reliability && <p className="mt-3 flex gap-1.5 text-[11px] text-muted-foreground"><Info className="mt-0.5 size-3.5 shrink-0" />{r.reliability}</p>}
    </section>
  );
}

function LevelBar({ level }: { level: Level }) {
  return (
    <div className="mt-2">
      <div className="h-2 overflow-hidden rounded-full bg-primary-soft"><div className="h-full rounded-full bg-primary transition-all duration-1000" style={{ width: `${LEVEL_PCT[level]}%` }} /></div>
      <p className="mt-1 text-[11px] font-medium capitalize text-primary">{level}</p>
    </div>
  );
}

/** Estimate card for the photo analysis: range, central guess and the reference scale for the chosen sex. */
function VisualEstimate({ rep }: { rep: VisualReport }) {
  if (!rep.sex) return null;
  const bands = VISUAL_BANDS[rep.sex];
  const active = rep.central != null ? visualBandIndex(rep.sex, rep.central) : -1;
  return (
    <div className="rounded-2xl bg-background p-4">
      <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider"><BarChart3 className="size-4 text-primary" /> Estimativa visual</p>
      {rep.range_low != null && rep.range_high != null && rep.central != null ? (
        <dl className="mt-2 space-y-1 text-sm">
          <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Percentual estimado</dt><dd className="font-bold">{fmt(rep.range_low)}% a {fmt(rep.range_high)}%</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Estimativa central</dt><dd className="font-bold">aprox. {fmt(rep.central)}%</dd></div>
          <div className="flex justify-between gap-3"><dt className="shrink-0 text-muted-foreground">Classificação visual</dt><dd className="text-right font-semibold">{bands[active]?.desc}</dd></div>
          {rep.confidence && <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Nível de confiança</dt><dd className="font-semibold capitalize">{rep.confidence}</dd></div>}
        </dl>
      ) : <p className="mt-2 text-sm">Não foi possível fazer uma estimativa confiável com estas fotos. Tente fotos mais claras, de corpo inteiro.</p>}
      <p className="mt-4 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Referência visual — {rep.sex === "male" ? "homens" : "mulheres"}</p>
      <ol className="mt-2 grid grid-cols-4 gap-1.5">
        {bands.map((b, i) => (
          <li key={b.label} aria-current={i === active} className={`rounded-xl px-1.5 py-2 text-center ${i === active ? "bg-primary text-primary-foreground shadow-md" : "bg-primary-soft"}`}>
            <p className="text-xs font-extrabold leading-tight">{b.label}</p>
            <p className={`mt-1 text-[9px] leading-tight ${i === active ? "opacity-90" : "text-muted-foreground"}`}>{b.desc}</p>
          </li>
        ))}
      </ol>
      <p className="mt-2 text-[10px] text-muted-foreground">Faixas visuais simplificadas para adultos. Não são classificação clínica nem valores ideais.</p>
    </div>
  );
}

export function VisualBlocks({ r }: { r: BodyFatRecord }) {
  const rep = reportOf(r);
  if (!rep) return r.ai_analysis ? <p className="mt-2 whitespace-pre-line text-sm">{r.ai_analysis}</p> : null;
  const texts = [{ title: "Região abdominal", t: rep.abdominal_region }, { title: "Aspectos gerais", t: rep.overall }].filter((x) => x.t);
  const blocks = [
    { icon: Layers, title: "Distribuição de gordura", d: rep.fat_distribution },
    { icon: Dumbbell, title: "Definição muscular", d: rep.muscle_definition },
    { icon: Activity, title: "Simetria e proporções", d: rep.symmetry },
  ];
  return (
    <div className="space-y-3">
      <div className="rounded-2xl bg-primary-soft p-4">
        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary"><Sparkles className="size-4" /> Análise corporal</p>
        <p className="mt-1.5 text-sm">{rep.summary}</p>
      </div>
      <VisualEstimate rep={rep} />
      {texts.map((x) => (
        <div key={x.title} className="rounded-2xl bg-background p-4">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider"><Scale className="size-4 text-primary" />{x.title}</p>
          <p className="mt-1.5 text-xs text-muted-foreground">{x.t}</p>
        </div>
      ))}
      <div className="grid gap-3 sm:grid-cols-3">
        {blocks.map(({ icon: Icon, title, d }) => (
          <div key={title} className="rounded-2xl bg-background p-4">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider"><Icon className="size-4 text-primary" />{title}</p>
            <p className="mt-1.5 text-xs text-muted-foreground">{d.note}</p>
            <LevelBar level={d.level} />
          </div>
        ))}
      </div>
      {rep.highlights.length > 0 && (
        <div className="rounded-2xl bg-background p-4">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider"><Star className="size-4 text-primary" /> Pontos de destaque</p>
          <ol className="mt-2 space-y-2">{rep.highlights.map((h, i) => (
            <li key={i} className="grid grid-cols-[auto_minmax(0,1fr)] gap-2 text-xs"><span className="flex size-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">{i + 1}</span>{h}</li>))}</ol>
        </div>
      )}
      <div className="rounded-2xl bg-background p-4">
        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider"><TrendingUp className="size-4 text-primary" /> Evolução</p>
        <p className="mt-1.5 text-xs text-muted-foreground">{rep.evolution ?? "Primeira análise visual. A comparação aparece a partir da próxima."}</p>
      </div>
      <p className="flex gap-2 rounded-2xl border border-primary/30 bg-background p-3 text-[11px] leading-relaxed"><ShieldAlert className="mt-0.5 size-4 shrink-0 text-primary" /><span>{VISUAL_WARNING}</span></p>
    </div>
  );
}

const POSES = [{ col: "photo_front", label: "Frente" }, { col: "photo_side", label: "Lado" }, { col: "photo_back", label: "Costas" }] as const;

export function PhotoCompare({ list, urls }: { list: BodyFatRecord[]; urls: Record<string, string> }) {
  const withPhotos = list.filter((r) => r.photo_front || r.photo_side || r.photo_back);
  const [pose, setPose] = useState<(typeof POSES)[number]>(POSES[0]);
  const [aId, setA] = useState<string>(); const [bId, setB] = useState<string>();
  const [zoom, setZoom] = useState<{ url: string; alt: string } | null>(null);
  if (!withPhotos.length) return null;
  const b = withPhotos.find((x) => x.id === bId) ?? withPhotos[withPhotos.length - 1]!;
  const a = withPhotos.length > 1 ? (withPhotos.find((x) => x.id === aId) ?? withPhotos[0]!) : null;
  const side = (x: BodyFatRecord, set: (id: string) => void, tag: string) => {
    const path = x[pose.col]; const url = path ? urls[path] : undefined; const alt = `${pose.label} — ${fmtDate(x.assessed_on)}`;
    return (
      <div className="min-w-0">
        <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{tag}</p>
        {withPhotos.length > 1 && <select aria-label={`Data ${tag}`} value={x.id} onChange={(e) => set(e.target.value)} className="mb-2 w-full rounded-lg border border-border bg-background px-2 py-1.5 text-xs">
          {withPhotos.map((o) => <option key={o.id} value={o.id}>{fmtDate(o.assessed_on)}</option>)}</select>}
        <button type="button" disabled={!url} onClick={() => url && setZoom({ url, alt })} className="group relative flex aspect-[3/4] w-full items-center justify-center overflow-hidden rounded-2xl bg-background">
          {url ? <><img src={url} alt={alt} className="size-full object-cover transition-transform duration-500 group-hover:scale-105" /><Expand className="absolute bottom-2 right-2 size-7 rounded-full bg-background/80 p-1.5 text-foreground" /></> : <span className="text-xs text-muted-foreground">Sem foto</span>}
        </button>
      </div>
    );
  };
  return (
    <section className="mt-5 rounded-3xl bg-surface p-4">
      <p className="flex items-center gap-2 font-semibold"><BarChart3 className="size-4 text-primary" /> Comparação de fotos</p>
      <div className="mt-3 grid grid-cols-3 gap-1 rounded-full bg-background p-1">
        {POSES.map((p) => <button key={p.col} onClick={() => setPose(p)} className={`rounded-full py-1.5 text-xs font-medium ${p.col === pose.col ? "bg-primary text-primary-foreground" : ""}`}>{p.label}</button>)}
      </div>
      <div className={`mt-3 grid gap-3 ${a ? "grid-cols-2" : "grid-cols-1"}`}>{a && side(a, setA, "Antes")}{side(b, setB, a ? "Depois" : "Atual")}</div>
      <Dialog open={!!zoom} onOpenChange={(o) => !o && setZoom(null)}>
        <DialogContent className="max-w-lg p-2"><DialogTitle className="sr-only">{zoom?.alt}</DialogTitle>{zoom && <img src={zoom.url} alt={zoom.alt} className="max-h-[80vh] w-full rounded-lg object-contain" />}</DialogContent>
      </Dialog>
    </section>
  );
}

export function CompositionChart({ list, kind }: { list: BodyFatRecord[]; kind: "formula" | "bioimpedance" }) {
  const data = list.filter((r) => r.kind === kind && r.body_fat_pct != null).map((r) => ({ date: fmtDate(r.assessed_on), pct: r.body_fat_pct, fat: r.fat_mass_kg, lean: r.lean_mass_kg }));
  if (data.length < 2) return <p className="py-10 text-center text-sm text-muted-foreground">São necessários ao menos 2 registros deste tipo para o gráfico.</p>;
  return (
    <div className="mt-3 h-60">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ left: -18, right: -10, top: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
          <XAxis dataKey="date" tick={{ fontSize: 10 }} />
          <YAxis yAxisId="kg" tick={{ fontSize: 10 }} />
          <YAxis yAxisId="pct" orientation="right" tick={{ fontSize: 10 }} domain={["auto", "auto"]} />
          <Tooltip formatter={(v, n) => [n === "% gordura" ? `${fmt(Number(v))}%` : `${fmt(Number(v))} kg`, n]} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Bar yAxisId="kg" dataKey="lean" name="Massa livre (kg)" stackId="m" fill="var(--primary-soft)" radius={[0, 0, 6, 6]} />
          <Bar yAxisId="kg" dataKey="fat" name="Massa gorda (kg)" stackId="m" fill="var(--primary)" fillOpacity={0.55} radius={[6, 6, 0, 0]} />
          <Line yAxisId="pct" type="monotone" dataKey="pct" name="% gordura" stroke="var(--primary)" strokeWidth={3} dot={{ r: 4 }} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
