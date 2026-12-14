import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { fetchProfile, fetchAssessments, updateProfile } from "@/lib/evolution";
import { Target, Bell, Ruler, Shield, HelpCircle, LogOut, ChevronRight, Dumbbell } from "lucide-react";
import { AppShell, PageHeader } from "@/components/fit/AppShell";

export const Route = createFileRoute("/_authenticated/perfil")({
  head: () => ({ meta: [
    { title: "Perfil — FIT AI" },
    { name: "description", content: "Seus dados, metas e preferências no FIT AI." },
    { property: "og:title", content: "Perfil — FIT AI" },
    { property: "og:description", content: "Seus dados, metas e preferências no FIT AI." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: PerfilPage,
});

const goals = ["Perder peso", "Ganhar massa", "Condicionamento"];
const menu = [
  { icon: Ruler, label: "Dados corporais" },
  { icon: Shield, label: "Privacidade e segurança" },
  { icon: HelpCircle, label: "Ajuda e suporte" },
];

function PerfilPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const profileQ = useQuery({ queryKey: ["profile"], queryFn: fetchProfile });
  const listQ = useQuery({ queryKey: ["assessments"], queryFn: fetchAssessments });
  const goal = profileQ.data?.goal ?? null;
  const setGoalM = useMutation({ mutationFn: (g: string) => updateProfile({ goal: g }), onSuccess: () => qc.invalidateQueries({ queryKey: ["profile"] }) });
  const name = profileQ.data?.full_name || "Aluno";
  const initials = name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  async function signOut() {
    await qc.cancelQueries(); qc.clear(); await supabase.auth.signOut(); navigate({ to: "/auth", replace: true });
  }
  const [notify, setNotify] = useState(true);
  return (
    <AppShell>
      <PageHeader title="Perfil" back />
      <section className="flex flex-col items-center text-center">
        <div className="flex size-24 items-center justify-center rounded-full text-3xl font-bold text-primary-foreground shadow-lg shadow-primary/30" style={{ background: "var(--gradient-primary)" }}>{initials}</div>
        <p className="mt-3 text-xl font-semibold">{name}</p>
      </section>

      <Link to="/evolucao" className="mt-5 flex items-center gap-3 rounded-2xl bg-surface p-4"><Dumbbell className="size-5 text-primary" /><span className="flex-1 font-medium">Avaliações registradas</span><span className="font-semibold">{listQ.data?.length ?? "—"}</span><ChevronRight className="size-5 text-muted-foreground" /></Link>

      <h2 className="mt-7 flex items-center gap-2 text-lg font-semibold"><Target className="size-5 text-primary" /> Meu objetivo</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        {goals.map((g) => (
          <button key={g} onClick={() => setGoalM.mutate(g)} disabled={setGoalM.isPending} className={`rounded-full px-4 py-2 text-sm font-medium ${g === goal ? "bg-primary text-primary-foreground" : "bg-surface"}`}>{g}</button>
        ))}
      </div>

      <ul className="mt-7 divide-y divide-border overflow-hidden rounded-2xl border border-border">
        <li className="flex items-center gap-3 p-4">
          <Bell className="size-5 text-primary" /><span className="flex-1 font-medium">Lembretes de treino</span>
          <button role="switch" aria-checked={notify} aria-label="Lembretes de treino" onClick={() => setNotify(!notify)} className={`relative h-6 w-11 rounded-full transition-colors ${notify ? "bg-primary" : "bg-border"}`}>
            <span className={`absolute top-0.5 size-5 rounded-full bg-background shadow transition-all ${notify ? "left-5.5" : "left-0.5"}`} />
          </button>
        </li>
        {menu.map(({ icon: I, label }) => (
          <li key={label}><button className="flex w-full items-center gap-3 p-4 text-left hover:bg-surface"><I className="size-5 text-primary" /><span className="flex-1 font-medium">{label}</span><ChevronRight className="size-5 text-muted-foreground" /></button></li>
        ))}
      </ul>

      <button onClick={signOut} className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-surface py-3 font-semibold text-destructive"><LogOut className="size-5" /> Sair</button>
    </AppShell>
  );
}
