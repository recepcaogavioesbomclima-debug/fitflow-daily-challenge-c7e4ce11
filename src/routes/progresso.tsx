import { createFileRoute, redirect } from "@tanstack/react-router";

// Old progress page showed sample numbers; real history lives in Minha Evolução.
export const Route = createFileRoute("/progresso")({
  beforeLoad: () => {
    throw redirect({ to: "/evolucao", statusCode: 301 });
  },
});
