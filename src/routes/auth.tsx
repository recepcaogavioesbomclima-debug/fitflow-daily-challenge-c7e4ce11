import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [
    { title: "Entrar — FIT AI" },
    { name: "description", content: "Entre no FIT AI para acompanhar sua evolução." },
  ] }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => { if (data.user) navigate({ to: "/evolucao", replace: true }); });
  }, [navigate]);

  async function signIn() {
    setLoading(true); setError(null);
    const res = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin + "/auth" });
    if (res && "error" in res && res.error) { setError("Não foi possível entrar. Tente novamente."); setLoading(false); return; }
    const { data } = await supabase.auth.getUser();
    if (data.user) navigate({ to: "/evolucao", replace: true });
    setLoading(false);
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-5 font-sans">
      <div className="w-full max-w-sm rounded-3xl bg-background p-8 text-center shadow-xl">
        <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-2xl text-xl font-bold text-primary-foreground" style={{ background: "var(--gradient-primary)" }}>AI</div>
        <h1 className="text-2xl font-bold">Bem-vindo ao FIT AI</h1>
        <p className="mt-2 text-sm text-muted-foreground">Entre para salvar suas avaliações, fotos e acompanhar sua evolução com segurança.</p>
        <button onClick={signIn} disabled={loading}
          className="mt-6 inline-flex h-11 w-full items-center justify-center gap-[10px] rounded-full border border-[#747775] bg-white px-3 text-sm font-medium leading-5 text-[#1F1F1F] disabled:opacity-60">
          <svg aria-hidden="true" width="18" height="18" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
          {loading ? "Entrando..." : "Continuar com o Google"}
        </button>
        {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
      </div>
    </div>
  );
}
