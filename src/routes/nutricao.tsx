import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Droplet, Plus, Minus, Coffee, Sun, Moon, Apple } from "lucide-react";
import { AppShell, PageHeader } from "@/components/fit/AppShell";

export const Route = createFileRoute("/nutricao")({
  head: () => ({ meta: [
    { title: "Nutrição — FIT AI" },
    { name: "description", content: "Seu plano alimentar, metas de macronutrientes e hidratação." },
    { property: "og:title", content: "Nutrição — FIT AI" },
    { property: "og:description", content: "Seu plano alimentar, metas de macronutrientes e hidratação." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: NutricaoPage,
});

const GOAL = 2200;
const meals = [
  { id: "cafe", icon: Coffee, name: "Café da manhã", items: "Ovos mexidos, pão integral, café", kcal: 420 },
  { id: "almoco", icon: Sun, name: "Almoço", items: "Frango grelhado, arroz, feijão, salada", kcal: 680 },
  { id: "lanche", icon: Apple, name: "Lanche", items: "Iogurte, banana, aveia", kcal: 310 },
  { id: "jantar", icon: Moon, name: "Jantar", items: "Salmão, batata-doce, legumes", kcal: 560 },
];
const macros = [
  { name: "Proteínas", value: 112, goal: 150 },
  { name: "Carboidratos", value: 190, goal: 260 },
  { name: "Gorduras", value: 48, goal: 70 },
];

function NutricaoPage() {
  const [eaten, setEaten] = useState<string[]>(["cafe", "almoco"]);
  const [water, setWater] = useState(5);
  const kcal = meals.filter((m) => eaten.includes(m.id)).reduce((a, m) => a + m.kcal, 0);
  const c = 2 * Math.PI * 34;
  const toggle = (id: string) => setEaten((e) => (e.includes(id) ? e.filter((x) => x !== id) : [...e, id]));
  return (
    <AppShell>
      <PageHeader title="Nutrição" back />
      <section className="flex items-center gap-5 rounded-3xl p-5 text-primary-foreground shadow-lg shadow-primary/30" style={{ background: "var(--gradient-primary)" }}>
        <svg viewBox="0 0 80 80" className="size-20 shrink-0 -rotate-90">
          <circle cx="40" cy="40" r="34" fill="none" stroke="currentColor" strokeOpacity=".25" strokeWidth="8" />
          <circle cx="40" cy="40" r="34" fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(kcal / GOAL, 1))} className="transition-all" />
        </svg>
        <div><p className="text-sm opacity-90">Calorias de hoje</p><p className="text-3xl font-bold">{kcal}</p><p className="text-xs opacity-80">de {GOAL} kcal • faltam {Math.max(GOAL - kcal, 0)}</p></div>
      </section>

      <section className="mt-4 space-y-3 rounded-3xl bg-surface p-5">
        {macros.map((m) => (
          <div key={m.name}>
            <div className="flex justify-between text-sm"><span className="font-medium">{m.name}</span><span className="text-muted-foreground">{m.value} / {m.goal} g</span></div>
            <div className="mt-1 h-2 rounded-full bg-primary-soft"><div className="h-full rounded-full bg-primary" style={{ width: `${(m.value / m.goal) * 100}%` }} /></div>
          </div>
        ))}
      </section>

      <h2 className="mt-7 text-lg font-semibold">Refeições</h2>
      <ul className="mt-3 space-y-2">
        {meals.map(({ id, icon: I, name, items, kcal: k }) => { const ok = eaten.includes(id); return (
          <li key={id} className="flex items-center gap-3 rounded-2xl border border-border p-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary"><I className="size-5" /></span>
            <span className="min-w-0 flex-1"><span className="block font-medium">{name} <span className="text-xs text-muted-foreground">• {k} kcal</span></span><span className="block truncate text-xs text-muted-foreground">{items}</span></span>
            <button onClick={() => toggle(id)} className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${ok ? "bg-primary text-primary-foreground" : "bg-surface text-primary"}`}>{ok ? "Feito" : "Registrar"}</button>
          </li>); })}
      </ul>

      <section className="mt-6 rounded-3xl bg-surface p-5">
        <div className="flex items-center justify-between">
          <div><p className="font-semibold">Hidratação</p><p className="text-sm text-muted-foreground">{(water * 0.25).toFixed(2).replace(".", ",")} L de 2,5 L</p></div>
          <div className="flex items-center gap-2">
            <button aria-label="Remover copo" onClick={() => setWater((w) => Math.max(w - 1, 0))} className="flex size-9 items-center justify-center rounded-full bg-background"><Minus className="size-4" /></button>
            <button aria-label="Adicionar copo" onClick={() => setWater((w) => Math.min(w + 1, 10))} className="flex size-9 items-center justify-center rounded-full bg-primary text-primary-foreground"><Plus className="size-4" /></button>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-10 gap-1">
          {Array.from({ length: 10 }, (_, i) => <Droplet key={i} className={`size-6 ${i < water ? "fill-primary text-primary" : "text-primary/30"}`} />)}
        </div>
      </section>
    </AppShell>
  );
}
