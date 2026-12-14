import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Search, Bookmark, Timer, ChevronRight } from "lucide-react";
import { AppShell, PageHeader } from "@/components/fit/AppShell";
import { exercises, groups } from "@/lib/fit-data";

export const Route = createFileRoute("/treinos")({
  head: () => ({ meta: [
    { title: "Biblioteca de exercícios — FIT AI" },
    { name: "description", content: "Encontre exercícios por grupo muscular e nível." },
    { property: "og:title", content: "Biblioteca de exercícios — FIT AI" },
    { property: "og:description", content: "Encontre exercícios por grupo muscular e nível." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Library,
});

function Library() {
  const [group, setGroup] = useState("Todos");
  const [saved, setSaved] = useState(false);
  const list = exercises.filter((e) => group === "Todos" || e.group === group);
  const [featured, ...rest] = list;
  return (
    <AppShell>
      <PageHeader title="Biblioteca de exercícios" back right={<button aria-label="Buscar" className="p-2"><Search className="size-5" /></button>} />
      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
        {groups.map((g) => (
          <button key={g} onClick={() => setGroup(g)} className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors ${g === group ? "bg-primary text-primary-foreground" : "bg-surface text-foreground hover:bg-primary-soft"}`}>{g}</button>
        ))}
      </div>
      {!featured ? <p className="mt-10 text-center text-sm text-muted-foreground">Nenhum exercício neste grupo ainda.</p> : <>
        <h2 className="mt-6 text-lg font-semibold">Em destaque</h2>
        <article className="relative mt-3 aspect-[4/3] overflow-hidden rounded-3xl">
          <img src={featured.image} alt={featured.name} className="size-full object-cover" />
          <div className="absolute inset-0 bg-linear-to-t from-foreground/90 via-foreground/20 to-transparent" />
          <button onClick={() => setSaved(!saved)} aria-label="Salvar" className="absolute right-4 top-4 text-primary-foreground"><Bookmark className={`size-5 ${saved ? "fill-current" : ""}`} /></button>
          <div className="absolute inset-x-4 bottom-4 flex items-end justify-between text-primary-foreground">
            <div><p className="text-lg font-semibold">{featured.name}</p><p className="text-xs opacity-80">{featured.tags}</p></div>
            <span className="flex items-center gap-1 rounded-full bg-background/20 px-3 py-1 text-xs backdrop-blur"><Timer className="size-3.5" />{featured.sets} séries</span>
          </div>
        </article>
        <ul className="mt-4 space-y-3">
          {rest.map((e) => (
            <li key={e.id} className="flex items-center gap-4 rounded-2xl border border-border p-2 pr-4">
              <img src={e.image} alt={e.name} loading="lazy" className="size-16 shrink-0 rounded-xl object-cover" />
              <div className="min-w-0 flex-1"><p className="truncate font-semibold">{e.name}</p><p className="text-xs text-muted-foreground">{e.group} • {e.level}</p></div>
              <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
            </li>
          ))}
        </ul>
      </>}
    </AppShell>
  );
}
