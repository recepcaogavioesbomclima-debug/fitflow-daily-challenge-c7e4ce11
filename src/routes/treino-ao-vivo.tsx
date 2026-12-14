import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Settings, Flame, Pause, Play, Check } from "lucide-react";
import { AppShell, PageHeader } from "@/components/fit/AppShell";
import { exercises } from "@/lib/fit-data";

export const Route = createFileRoute("/treino-ao-vivo")({
  head: () => ({ meta: [
    { title: "Treino ao vivo — FIT AI" },
    { name: "description", content: "Acompanhe séries, descanso e progresso do seu treino em tempo real." },
    { property: "og:title", content: "Treino ao vivo — FIT AI" },
    { property: "og:description", content: "Acompanhe séries, descanso e progresso do seu treino em tempo real." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Live,
});

const REST = 60;

function Live() {
  const [done, setDone] = useState<string[]>(["flexao", "rosca"]);
  const [left, setLeft] = useState(25);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || left <= 0) return;
    const t = setTimeout(() => setLeft((l) => l - 1), 1000);
    return () => clearTimeout(t);
  }, [left, paused]);
  const next = exercises.find((e) => !done.includes(e.id));
  const c = 2 * Math.PI * 52;
  const toggle = (id: string) => setDone((d) => (d.includes(id) ? d.filter((x) => x !== id) : [...d, id]));
  const mm = String(Math.floor(left / 60)).padStart(2, "0"), ss = String(left % 60).padStart(2, "0");
  return (
    <AppShell hideNav>
      <PageHeader title="Treino ao vivo" back right={<button aria-label="Configurações" className="p-2"><Settings className="size-5" /></button>} />
      <section className="flex items-center gap-3 rounded-3xl p-4 text-primary-foreground" style={{ background: "var(--gradient-primary)" }}>
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-background/20"><Flame className="size-5" /></span>
        <div className="min-w-0 flex-1"><p className="truncate font-semibold">Corpo inteiro — Força</p><p className="text-xs opacity-80">30 min • 4 exercícios</p></div>
        <Link to="/" className="rounded-xl bg-background/20 px-4 py-2 text-sm font-semibold">Encerrar</Link>
      </section>

      <section className="mt-4 rounded-3xl bg-surface p-4">
        <div className="grid grid-cols-2 items-center gap-3">
          <button onClick={() => setLeft(REST)} aria-label="Reiniciar descanso" className="relative mx-auto">
            <svg viewBox="0 0 120 120" className="size-32 -rotate-90">
              <circle cx="60" cy="60" r="52" fill="none" className="stroke-primary-soft" strokeWidth="10" />
              <circle cx="60" cy="60" r="52" fill="none" className="stroke-primary transition-all" strokeWidth="10" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - left / REST)} />
            </svg>
            <span className="absolute inset-0 flex flex-col items-center justify-center"><span className="text-2xl font-bold">{mm}:{ss}</span><span className="text-xs text-muted-foreground">Descanso</span></span>
          </button>
          <div className="min-w-0">
            {next ? <>
              <p className="text-xs text-muted-foreground">Próximo exercício</p>
              <p className="truncate text-lg font-semibold">{next.name}</p>
              <p className="text-xs text-muted-foreground">{next.sets} séries • {next.reps} reps</p>
              <img src={next.image} alt={next.name} className="mt-2 aspect-[4/3] w-full rounded-xl object-cover" />
            </> : <p className="font-semibold text-primary">Treino concluído! 🎉</p>}
          </div>
        </div>
        <div className="mt-4 grid grid-cols-3 divide-x divide-border rounded-2xl bg-background py-3 text-center">
          <div><p className="font-semibold">{next?.reps ?? 0}</p><p className="text-xs text-muted-foreground">Reps</p></div>
          <div><p className="font-semibold">{next?.sets ?? 0}</p><p className="text-xs text-muted-foreground">Séries</p></div>
          <div><p className="font-semibold">{REST}s</p><p className="text-xs text-muted-foreground">Descanso</p></div>
        </div>
      </section>

      <div className="mt-6 flex items-center justify-between"><h2 className="font-semibold">Progresso do treino</h2><span className="text-xs text-muted-foreground">{done.length} / {exercises.length} exercícios</span></div>
      <div className="mt-2 h-2 rounded-full bg-primary-soft"><div className="h-full rounded-full bg-primary transition-all" style={{ width: `${(done.length / exercises.length) * 100}%` }} /></div>
      <ul className="mt-4 space-y-2">
        {exercises.map((e, i) => { const ok = done.includes(e.id); return (
          <li key={e.id}>
            <button onClick={() => toggle(e.id)} className="flex w-full items-center gap-3 rounded-2xl bg-surface p-3 text-left">
              <span className={`flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${ok ? "bg-primary text-primary-foreground" : "bg-primary-soft text-primary"}`}>{ok ? <Check className="size-4" /> : i + 1}</span>
              <span className="min-w-0 flex-1"><span className="block truncate font-medium">{e.name}</span><span className="text-xs text-muted-foreground">{e.reps} reps • {e.sets} séries</span></span>
              <span className={`flex size-5 items-center justify-center rounded-full border-2 ${ok ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground"}`}>{ok && <Check className="size-3" />}</span>
            </button>
          </li>); })}
      </ul>

      <div className="fixed bottom-0 left-1/2 grid w-full max-w-md -translate-x-1/2 grid-cols-[auto_minmax(0,1fr)] gap-3 border-t border-border bg-background p-4">
        <div className="flex items-center gap-2 rounded-2xl bg-surface px-4 py-2"><Flame className="size-5 text-primary" /><div><p className="text-xs text-muted-foreground">Calorias</p><p className="text-sm font-semibold">{120 + done.length * 40} / 300</p></div></div>
        <button onClick={() => setPaused(!paused)} className="flex items-center justify-center gap-2 rounded-2xl bg-primary font-semibold text-primary-foreground shadow-lg shadow-primary/30">
          {paused ? <><Play className="size-5" /> Retomar</> : <><Pause className="size-5" /> Pausar</>}
        </button>
      </div>
    </AppShell>
  );
}
