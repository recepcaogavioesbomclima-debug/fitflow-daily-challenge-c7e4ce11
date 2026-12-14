import { createFileRoute, Link } from "@tanstack/react-router";
import { Menu, Bell, Flame, Footprints, Moon, Heart, Dumbbell, Play, BookOpen, CalendarDays, PersonStanding, Apple, ChevronRight, BarChart3 } from "lucide-react";
import { AppShell } from "@/components/fit/AppShell";
import banner from "@/assets/banner.jpg.asset.json";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "Início — FIT AI" },
    { name: "description", content: "Seu progresso diário, treino do dia e acesso rápido no FIT AI." },
    { property: "og:title", content: "Início — FIT AI" },
    { property: "og:description", content: "Seu progresso diário, treino do dia e acesso rápido no FIT AI." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Index,
});

const stats = [
  { icon: Flame, value: "320", label: "Calorias" },
  { icon: Footprints, value: "6.580", label: "Passos" },
  { icon: Moon, value: "7h 30m", label: "Sono" },
  { icon: Heart, value: "138", label: "BPM" },
];
const quick = [
  { icon: BookOpen, label: "Exercícios", to: "/treinos" },
  { icon: CalendarDays, label: "Plano de treino", to: "/treino-ao-vivo" },
  { icon: PersonStanding, label: "Corpo", to: "/evolucao" },
  { icon: Apple, label: "Nutrição", to: "/nutricao" },
] as const;

function Index() {
  const pct = 78; const c = 2 * Math.PI * 34;
  return (
    <AppShell>
      <div className="mb-5 flex items-center justify-between">
        <button aria-label="Menu" className="rounded-full p-2 hover:bg-surface"><Menu className="size-6" /></button>
        <span className="text-sm font-bold tracking-wide text-primary">FIT AI</span>
        <button aria-label="Notificações" className="relative rounded-full p-2 hover:bg-surface"><Bell className="size-6" /><span className="absolute right-2 top-2 size-2 rounded-full bg-primary" /></button>
      </div>

      <section className="flex items-center gap-5 rounded-3xl p-5 text-primary-foreground shadow-lg shadow-primary/30" style={{ background: "var(--gradient-primary)" }}>
        <svg viewBox="0 0 80 80" className="size-20 -rotate-90">
          <circle cx="40" cy="40" r="34" fill="none" stroke="currentColor" strokeOpacity=".25" strokeWidth="8" />
          <circle cx="40" cy="40" r="34" fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} />
        </svg>
        <div className="flex-1"><p className="text-sm opacity-90">Progresso diário</p><p className="text-4xl font-bold">{pct}%</p></div>
        <BarChart3 className="size-9 opacity-80" />
      </section>

      <section className="mt-4 grid grid-cols-4 gap-2">
        {stats.map(({ icon: I, value, label }) => (
          <div key={label} className="flex flex-col items-center rounded-2xl bg-surface py-3">
            <I className="mb-1 size-5 text-primary" /><span className="text-sm font-semibold">{value}</span><span className="text-[11px] text-muted-foreground">{label}</span>
          </div>
        ))}
      </section>

      <div className="mt-7 flex items-center justify-between"><h2 className="text-lg font-semibold">Treino de hoje</h2><Link to="/treinos" className="text-sm font-semibold text-primary">Ver plano</Link></div>
      <Link to="/treino-ao-vivo" className="mt-3 flex items-center gap-4 rounded-2xl bg-primary-soft p-4 transition-transform hover:scale-[1.01]">
        <Dumbbell className="size-9 shrink-0 text-primary" />
        <div className="min-w-0 flex-1"><p className="truncate font-semibold">Corpo inteiro — Força</p><p className="text-sm text-muted-foreground">4 exercícios • 30 min</p></div>
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"><Play className="size-5 fill-current" /></span>
      </Link>

      <h2 className="mt-7 text-lg font-semibold">Acesso rápido</h2>
      <section className="mt-3 grid grid-cols-4 gap-2">
        {quick.map(({ icon: I, label, to }) => (
          <Link key={label} to={to} className="flex flex-col items-center gap-2 rounded-2xl bg-surface px-1 py-4 text-center text-[11px] font-medium hover:bg-primary-soft">
            <I className="size-6 text-primary" />{label}
          </Link>
        ))}
      </section>

      <section className="relative mt-6 overflow-hidden rounded-3xl p-5 text-primary-foreground" style={{ background: "var(--gradient-primary)" }}>
        <img src={banner.url} alt="" className="absolute inset-y-0 right-0 h-full w-3/5 object-cover opacity-80" style={{ maskImage: "linear-gradient(to right, transparent, black 40%)" }} />
        <div className="relative">
          <p className="text-xl font-semibold leading-tight">Mais forte<br />Mais em forma<br />Mais saudável</p>
          <button className="mt-4 inline-flex items-center gap-1 rounded-full bg-background px-4 py-2 text-xs font-semibold text-primary">Participar do desafio <ChevronRight className="size-4" /></button>
        </div>
      </section>
    </AppShell>
  );
}
