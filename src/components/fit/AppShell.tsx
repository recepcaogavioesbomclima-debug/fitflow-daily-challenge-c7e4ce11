import { Link } from "@tanstack/react-router";
import { Home, Dumbbell, BarChart3, Apple, User, ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";

const nav = [
  { to: "/", label: "Início", icon: Home },
  { to: "/treinos", label: "Treinos", icon: Dumbbell },
  { to: "/evolucao", label: "Evolução", icon: BarChart3 },
  { to: "/nutricao", label: "Nutrição", icon: Apple },
  { to: "/perfil", label: "Perfil", icon: User },
] as const;

export function AppShell({ children, hideNav }: { children: ReactNode; hideNav?: boolean }) {
  return (
    <div className="min-h-screen bg-surface font-sans">
      <div className="mx-auto flex min-h-screen max-w-md flex-col bg-background shadow-xl">
        <main className="flex-1 px-5 pb-28 pt-6">{children}</main>
        {!hideNav && (
          <nav className="fixed bottom-0 left-1/2 z-20 grid w-full max-w-md -translate-x-1/2 grid-cols-5 border-t border-border bg-background/95 px-2 py-3 backdrop-blur">
            {nav.map(({ to, label, icon: Icon }) => (
              <Link key={to} to={to} activeOptions={{ exact: to === "/" }}
                className="flex flex-col items-center gap-1 text-[11px] font-medium text-muted-foreground transition-colors data-[status=active]:text-primary">
                <Icon className="size-5" />
                {label}
              </Link>
            ))}
          </nav>
        )}
      </div>
    </div>
  );
}

export function PageHeader({ title, back, right }: { title: string; back?: boolean; right?: ReactNode }) {
  return (
    <header className="mb-6 grid grid-cols-[2.5rem_minmax(0,1fr)_2.5rem] items-center">
      {back ? (
        <Link to="/" aria-label="Voltar" className="flex size-10 items-center justify-center rounded-full hover:bg-surface"><ArrowLeft className="size-5" /></Link>
      ) : <span />}
      <h1 className="truncate text-center text-lg font-semibold">{title}</h1>
      <div className="flex justify-end">{right}</div>
    </header>
  );
}
