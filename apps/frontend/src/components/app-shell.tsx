import type { ReactNode } from "react";
import { SettingsIcon } from "lucide-react";
import { Link } from "react-router";
import type { ProcessStatus, Stage } from "@/api";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { stageName, stages } from "@/stages";

// A barra do topo, igual em todas as páginas: a marca volta para os Processos, o caminho diz onde se
// está e as ações da página ficam à direita.
export function TopBar({ here, children }: { here?: ReactNode; children?: ReactNode }) {
  return (
    <header className="bg-background sticky top-0 z-30 flex h-16 items-center gap-4 border-b px-4 sm:px-6">
      <Link
        to="/"
        aria-label="PROBE, lista de Processos"
        className="font-display focus-visible:ring-ring/50 rounded-sm text-2xl leading-none font-extrabold outline-none focus-visible:ring-[3px]"
      >
        PROBE<span className="text-primary">.</span>
      </Link>
      {here && (
        <nav aria-label="Caminho" className="text-muted-foreground hidden min-w-0 items-center gap-2 text-sm md:flex">
          <Link to="/" className="hover:text-foreground shrink-0 hover:underline">
            Processos
          </Link>
          <span aria-hidden>/</span>
          <span className="text-foreground min-w-0 truncate">{here}</span>
        </nav>
      )}
      <div className="ml-auto flex shrink-0 items-center gap-2">{children}</div>
    </header>
  );
}

export function SettingsLink() {
  return (
    <Button asChild variant="ghost">
      <Link to="/settings" aria-label="Configuração">
        <SettingsIcon aria-hidden />
        <span className="max-sm:hidden">Configuração</span>
      </Link>
    </Button>
  );
}

export type StageState = "done" | "current" | "ahead";

export function stageState(stage: Stage, current: Stage, status: ProcessStatus): StageState {
  if (status === "finalized") return "done";
  const order = (value: Stage) => stages.findIndex((item) => item.stage === value);
  return order(stage) < order(current) ? "done" : stage === current ? "current" : "ahead";
}

const stateText: Record<StageState, string> = { done: "confirmada", current: "atual", ahead: "ainda não aberta" };

// Os blocos P·R·O·B·E: tinta no que foi confirmado, cobalto na Etapa atual, papel no que falta.
export function StageTiles({ current, status }: { current: Stage; status: ProcessStatus }) {
  return (
    <ol className="flex gap-1" aria-label="Etapas do PROBE">
      {stages.map(({ stage }) => {
        const state = stageState(stage, current, status);
        return (
          <li
            key={stage}
            title={`${stageName(stage)}: ${stateText[state]}`}
            aria-current={state === "current" ? "step" : undefined}
            className={cn(
              "font-display grid size-8 place-items-center rounded-sm border text-base leading-none font-bold",
              state === "done" && "border-ink bg-ink text-paper",
              state === "current" && "border-primary bg-primary text-white",
              state === "ahead" && "bg-card text-muted-foreground",
            )}
          >
            {stage}
            <span className="sr-only">, {stateText[state]}</span>
          </li>
        );
      })}
    </ol>
  );
}
