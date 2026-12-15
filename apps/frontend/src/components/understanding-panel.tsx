import { useState, type ReactNode } from "react";
import { BookOpenTextIcon } from "lucide-react";
import { getUnderstanding, type Understanding } from "@/api";
import { itemDetails } from "@/components/constraints-and-preferences";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { pendencyReasonText, stageName, stagePointStatusText } from "@/stages";

// Resumo do entendimento atual do Processo, consultável a qualquer momento. É lido ao abrir o painel,
// a partir do que está gravado; não chama a IA.
export function UnderstandingPanel({ processId }: { processId: string }) {
  const [state, setState] = useState<{ kind: "idle" | "loading" | "error" } | { kind: "loaded"; understanding: Understanding }>({
    kind: "idle",
  });

  function load() {
    setState({ kind: "loading" });
    getUnderstanding(processId).then(
      (understanding) => setState({ kind: "loaded", understanding }),
      () => setState({ kind: "error" }),
    );
  }

  return (
    <Sheet
      onOpenChange={(open) => {
        if (open) load();
      }}
    >
      <SheetTrigger asChild>
        <Button variant="outline" aria-label="Resumo do entendimento atual">
          <BookOpenTextIcon aria-hidden />
          <span className="max-sm:hidden">Resumo</span>
        </Button>
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Resumo do entendimento atual</SheetTitle>
          <SheetDescription>O que está gravado neste Processo até agora.</SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-7 px-6 py-7 text-sm">
          {state.kind === "loading" && (
            <>
              <p role="status" className="sr-only">
                Carregando…
              </p>
              <Skeleton className="h-20" />
              <Skeleton className="h-32" />
              <Skeleton className="h-24" />
            </>
          )}
          {state.kind === "error" && <p className="text-destructive">Não foi possível carregar o resumo.</p>}
          {state.kind === "loaded" && <UnderstandingView understanding={state.understanding} />}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function Part({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-lg leading-tight font-bold">{title}</h3>
      {children}
    </section>
  );
}

function UnderstandingView({ understanding }: { understanding: Understanding }) {
  return (
    <>
      <Part title="Enunciado do problema">
        <p className="whitespace-pre-wrap">{understanding.problemStatement ?? "Ainda não confirmado."}</p>
      </Part>
      <Part title={`Etapa ${understanding.currentStage} · ${stageName(understanding.currentStage)}`}>
        <ul className="flex flex-col gap-1">
          {understanding.stagePoints.map((point) => (
            <li key={point.key}>
              {point.name}: <span className="text-muted-foreground">{stagePointStatusText[point.status]}</span>
              {point.justification && <span className="text-muted-foreground"> ({point.justification})</span>}
              {point.status === "absent" && <span className="text-muted-foreground"> ({point.absence})</span>}
            </li>
          ))}
        </ul>
      </Part>
      {understanding.constraints.length + understanding.preferences.length > 0 &&
        [
          { title: "Restrições (inegociáveis)", items: understanding.constraints },
          { title: "Preferências (negociáveis)", items: understanding.preferences },
        ].map(({ title, items }) => (
          <Part key={title} title={title}>
            <ul className="flex flex-col gap-1">
              {items.length === 0 && <li className="text-muted-foreground">Nenhuma.</li>}
              {items.map((item, index) => (
                <li key={index}>
                  {item.statement}
                  {itemDetails(item) && <span className="text-muted-foreground"> ({itemDetails(item)})</span>}
                </li>
              ))}
            </ul>
          </Part>
        ))}
      {understanding.options.length > 0 && (
        <Part title="Opções aceitas">
          <ul className="flex flex-col gap-1">
            {understanding.options.map((option, index) => (
              <li key={index}>
                {option.statement}
                <span className="text-muted-foreground"> ({viabilitySummary(option)})</span>
              </li>
            ))}
          </ul>
        </Part>
      )}
      {understanding.chosenOption && (
        <Part title="Escolha">
          <p className="font-semibold">{understanding.chosenOption.statement}</p>
          {!understanding.chosenOption.viable && (
            <p className="text-destructive">A Opção escolhida deixou de ser viável: registre uma nova Escolha.</p>
          )}
          {understanding.chosenOption.discards.length > 0 && (
            <ul className="text-muted-foreground flex flex-col gap-1">
              {understanding.chosenOption.discards.map((discard, index) => (
                <li key={index}>
                  Descartada “{discard.statement}”: {discard.reason}
                </li>
              ))}
            </ul>
          )}
        </Part>
      )}
      {understanding.executionPlan.some((element) => element.text !== null) && (
        <Part title="Plano de execução">
          <ul className="flex flex-col gap-2">
            {understanding.executionPlan.map((element) => (
              <li key={element.key}>
                <span className="font-semibold">{element.name}:</span>{" "}
                {element.text ?? <span className="text-muted-foreground">ainda não escrito</span>}
                {element.text !== null && (
                  <span className="text-muted-foreground"> · {planCompatibilityText[element.compatibility]}</span>
                )}
              </li>
            ))}
          </ul>
        </Part>
      )}
      {understanding.blocks.map((block) => (
        <Part key={block.number} title={`Bloco ${block.number}${block.inherited ? " · Respostas herdadas" : ""}`}>
          <p className="whitespace-pre-wrap">
            {block.synthesis ?? <span className="text-muted-foreground">Síntese ainda não confirmada.</span>}
          </p>
          <ul className="text-muted-foreground flex flex-col gap-1 text-xs">
            {block.answers.map((answer) => (
              <li key={answer.questionId}>
                {answer.wording} —{" "}
                {answer.unknown
                  ? "não sei (Pendência)"
                  : answer.answer === null
                    ? "sem resposta"
                    : `${answer.answer}${answer.confirmed ? "" : " (provisória)"}`}
              </li>
            ))}
          </ul>
        </Part>
      ))}
      {understanding.openPendencies.length > 0 && (
        <Part title="Pendências abertas">
          <ul className="flex flex-col gap-1">
            {understanding.openPendencies.map((pendency) => (
              <li key={`${pendency.reason}-${pendency.wording}`}>
                {pendencyReasonText[pendency.reason]}: {pendency.wording}
              </li>
            ))}
          </ul>
        </Part>
      )}
    </>
  );
}

const planCompatibilityText: Record<Understanding["executionPlan"][number]["compatibility"], string> = {
  not_recorded: "ainda não escrito",
  not_assessed: "sem Avaliação do Jev",
  outdated: "Avaliação de uma Escolha anterior",
  assessment_failed: "a Avaliação do Jev falhou",
  awaiting_decision: "o Jev não confirma a compatibilidade com a Escolha",
  compatible: "compatível com a Escolha",
  kept: "mantido por você",
};

function viabilitySummary({ viability, violations }: Understanding["options"][number]): string {
  if (viability === "viable") return "viável";
  if (viability === "inviable") return `inviável: viola ${violations.map((violation) => `“${violation.statement}”`).join(", ")}`;
  return "viabilidade sem decisão";
}
