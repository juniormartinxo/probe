import { useEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { ArrowDownIcon, TriangleAlertIcon } from "lucide-react";
import type { ProcessDetail, Stage } from "@/api";
import { stageState, type StageState } from "@/components/app-shell";
import { KeepWords } from "@/components/keep-words";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { nextStep, stagesToReview } from "@/process-progress";
import { stageName, stages } from "@/stages";

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Troca a coluna aberta com a transição do navegador, quando ele a tem; `done` roda com a troca já na
// página.
function transition(update: () => void, done: () => void) {
  const apply = () => {
    flushSync(update);
    done();
  };
  // Fora do quadro atual também sem transição: flushSync não roda dentro de um efeito.
  if (!document.startViewTransition || reducedMotion()) return queueMicrotask(apply);
  document.startViewTransition(apply);
}

// O Processo aberto como um quadro de cinco colunas, uma por Etapa do PROBE. Uma fica aberta, com o
// trabalho; as outras são lombadas com o que já foi decidido. Ao confirmar uma Etapa, a seguinte abre.
// Os painéis continuam montados quando fechados: nada do que está nos campos se perde ao trocar.
export function StageColumns({ process, renderPanel }: { process: ProcessDetail; renderPanel: (stage: Stage) => ReactNode }) {
  const { currentStage } = process;
  // A Etapa que o usuário foi consultar; null acompanha a atual.
  const [visited, setVisited] = useState<Stage | null>(null);
  // A Etapa atual já mostrada: quando ela muda, a coluna nova abre com a mesma transição.
  const [shownStage, setShownStage] = useState(currentStage);
  const open = visited ?? shownStage;
  const heading = useRef<HTMLHeadingElement>(null);

  function arrive() {
    window.scrollTo({ top: 0 });
    // O leitor de tela e o teclado seguem a coluna que abriu.
    heading.current?.focus({ preventScroll: true });
  }

  function show(stage: Stage) {
    transition(() => setVisited(stage === currentStage ? null : stage), arrive);
  }

  // Confirmada a Etapa, a coluna aberta passa a ser a da Etapa nova.
  useEffect(() => {
    if (shownStage === currentStage) return;
    transition(() => {
      setShownStage(currentStage);
      setVisited(null);
    }, arrive);
  }, [currentStage, shownStage]);

  const review = stagesToReview(process);
  const columns = stages.map(({ stage }) => {
    const state = stageState(stage, currentStage, process.status);
    // Uma Etapa à frente só abre se já tem o que ver: os Blocos de Respostas herdadas de um Desdobramento.
    const openable = state !== "ahead" || process.blocks.some((block) => block.stage === stage);
    return { stage, state, openable, needsReview: review.has(stage) };
  });

  // A matriz com quatro ou mais Opções precisa da largura: as lombadas ficam só com a letra.
  const narrowSpines = open === "B" && process.comparisonMatrix.length >= 4;

  return (
    <>
      <nav aria-label="Etapas do PROBE" className="bg-background sticky top-16 z-20 flex gap-1.5 border-b px-4 py-2.5 lg:hidden">
        {columns.map((column) => (
          <button
            key={column.stage}
            type="button"
            disabled={!column.openable}
            aria-current={column.stage === open ? "true" : undefined}
            aria-label={`Etapa ${column.stage}, ${stageName(column.stage)}${column.needsReview ? ", pede revisão" : ""}`}
            onClick={() => show(column.stage)}
            className={cn(
              "font-display focus-visible:ring-ring/50 relative grid h-11 flex-1 place-items-center rounded-md border text-xl leading-none font-bold outline-none focus-visible:ring-[3px]",
              column.state === "done" && "border-ink bg-ink text-paper",
              column.state === "current" && "border-primary bg-primary text-white",
              column.state === "ahead" && "bg-card text-muted-foreground",
              column.stage === open && "ring-foreground ring-offset-background ring-2 ring-offset-2",
            )}
          >
            {column.stage}
            {column.needsReview && <span aria-hidden className="bg-signal absolute top-1.5 right-1.5 size-2.5 rounded-full" />}
          </button>
        ))}
      </nav>

      <div className="lg:flex">
        {columns.map((column) => {
          const isOpen = column.stage === open;
          return [
            !isOpen && <Spine key={`spine-${column.stage}`} process={process} {...column} narrow={narrowSpines} onOpen={() => show(column.stage)} />,
            <section
              key={`panel-${column.stage}`}
              hidden={!isOpen}
              aria-labelledby={`stage-heading-${column.stage}`}
              className="bg-card min-h-[calc(100svh-4rem)] min-w-0 flex-1 lg:border-r lg:last:border-r-0"
              style={{ viewTransitionName: isOpen ? `stage-${column.stage}` : undefined }}
            >
              <PanelHeader
                process={process}
                stage={column.stage}
                state={column.state}
                needsReview={column.needsReview}
                headingRef={isOpen ? heading : undefined}
                onBack={() => show(currentStage)}
              />
              <div className="mx-auto flex max-w-[62rem] flex-col gap-9 px-4 py-7 sm:px-8 sm:py-9">{renderPanel(column.stage)}</div>
            </section>,
          ];
        })}
      </div>
    </>
  );
}

function PanelHeader({
  process,
  stage,
  state,
  needsReview,
  headingRef,
  onBack,
}: {
  process: ProcessDetail;
  stage: Stage;
  state: StageState;
  needsReview: boolean;
  headingRef?: React.Ref<HTMLHeadingElement>;
  onBack: () => void;
}) {
  const step = state === "current" ? nextStep(process) : null;

  function goToStep() {
    const target = step && document.getElementById(step.target);
    if (!target) return;
    target.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });
    target.focus({ preventScroll: true });
  }

  return (
    <header
      className={cn(
        "flex flex-wrap items-center gap-x-5 gap-y-4 px-4 py-4 sm:px-8 lg:sticky lg:top-16 lg:z-10",
        state === "done" ? "bg-ink text-paper" : state === "current" ? "bg-primary text-white" : "bg-secondary text-foreground",
      )}
    >
      <span aria-hidden className="font-display hidden text-[4rem] leading-[0.8] font-extrabold sm:block">
        {stage}
      </span>
      <div className="min-w-0 flex-1 max-sm:basis-full">
        <h2
          ref={headingRef}
          id={`stage-heading-${stage}`}
          tabIndex={-1}
          className="text-[1.75rem] leading-tight font-bold outline-none"
        >
          <span className="sr-only">Etapa {stage}: </span>
          {stageName(stage)}
        </h2>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <PanelStatus process={process} stage={stage} state={state} />
          {needsReview && <ReviewFlag />}
        </div>
      </div>
      {step && (
        <Button variant="paper" onClick={goToStep}>
          {step.label}
          <ArrowDownIcon aria-hidden />
        </Button>
      )}
      {state !== "current" && (
        <Button variant="paper" className={state === "done" ? "text-ink" : undefined} onClick={onBack}>
          Voltar à Etapa {process.currentStage}
        </Button>
      )}
    </header>
  );
}

function PanelStatus({ process, stage, state }: { process: ProcessDetail; stage: Stage; state: StageState }) {
  if (state === "done") {
    const confirmation = process.stageConfirmations.find((item) => item.stage === stage);
    return (
      <p className="text-ink-muted text-sm">
        Confirmada{confirmation && ` em ${formatDate(confirmation.confirmedAt)}`}
        {confirmation?.withoutAssessment && " · sem Avaliação do Jev"}
      </p>
    );
  }
  if (state === "ahead") return <p className="text-sm">Esta Etapa ainda não abriu.</p>;
  if (!process.problemStatement) return <p className="text-sm">O enunciado ainda não foi confirmado.</p>;
  const total = process.stagePoints.length;
  const open = process.stagePoints.filter((point) => point.status === "open").length;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <span aria-hidden className="flex gap-1">
        {process.stagePoints.map((point) => (
          <span key={point.key} className={cn("h-2 w-6 rounded-[2px]", point.status === "open" ? "bg-white/30" : "bg-white")} />
        ))}
      </span>
      <p className="text-sm">{open === 0 ? "Nenhum Ponto aberto" : `${open} de ${total} Pontos ainda ${open === 1 ? "aberto" : "abertos"}`}</p>
    </div>
  );
}

function ReviewFlag({ className, labelClassName }: { className?: string; labelClassName?: string }) {
  return (
    <span
      className={cn(
        "bg-destructive inline-flex w-fit items-center gap-1.5 rounded-sm px-2 py-1 text-xs leading-tight font-semibold text-white",
        className,
      )}
    >
      <TriangleAlertIcon aria-hidden className="size-4 shrink-0" />
      <span className={labelClassName}>Pede revisão</span>
    </span>
  );
}

// A coluna fechada: a letra, o nome e o que ficou decidido nela. Em telas médias, só a letra.
function Spine({
  process,
  stage,
  state,
  openable,
  needsReview,
  narrow,
  onOpen,
}: {
  process: ProcessDetail;
  stage: Stage;
  state: StageState;
  openable: boolean;
  needsReview: boolean;
  narrow: boolean;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      disabled={!openable}
      onClick={onOpen}
      aria-label={`${openable ? "Abrir " : ""}Etapa ${stage}, ${stageName(stage)}${needsReview ? ", pede revisão" : ""}`}
      style={{ viewTransitionName: `stage-${stage}` }}
      className={cn(
        "sticky top-16 hidden h-[calc(100svh-4rem)] w-[4.5rem] shrink-0 flex-col items-stretch gap-5 overflow-hidden border-r px-3 py-6 text-left transition-colors duration-150 outline-none last:border-r-0 focus-visible:ring-[3px] focus-visible:ring-inset lg:flex",
        !narrow && "xl:w-[clamp(10.5rem,12vw,13rem)] xl:px-5",
        state === "done" && "border-ink-line bg-ink text-paper hover:bg-secondary-foreground focus-visible:ring-white/70",
        state === "current" && "bg-primary hover:bg-cobalt-deep text-white focus-visible:ring-white/70",
        state === "ahead" && "text-muted-foreground bg-grid-paper focus-visible:ring-ring/50",
        state === "ahead" && openable && "hover:text-foreground hover:bg-card",
      )}
    >
      <span className={cn("flex flex-col gap-2.5", narrow ? "items-center" : "max-xl:items-center")}>
        <span className={cn("font-display text-[2.75rem] leading-[0.8] font-extrabold", !narrow && "xl:text-[4rem]")}>{stage}</span>
        <span className={cn("font-display hidden text-xl leading-tight font-bold", !narrow && "xl:block")}>{stageName(stage)}</span>
      </span>
      {needsReview && <ReviewFlag className={narrow ? "mx-auto" : "max-xl:mx-auto"} labelClassName={narrow ? "sr-only" : "max-xl:sr-only"} />}
      <span className={cn("hidden min-h-0 flex-col gap-3 text-xs", !narrow && "xl:flex")}>
        <SpineSummary process={process} stage={stage} state={state} />
      </span>
    </button>
  );
}

function SpineSummary({ process, stage, state }: { process: ProcessDetail; stage: Stage; state: StageState }) {
  if (state === "ahead") {
    const before = stages[stages.findIndex((item) => item.stage === stage) - 1];
    return before ? <span>Abre depois da Etapa{"\u00a0"}{before.stage}</span> : null;
  }
  if (state === "current") return <span>Etapa atual</span>;
  if (stage === "P") return <span className="line-clamp-[12]"><KeepWords text={process.problemStatement?.statement ?? ""} /></span>;
  if (stage === "R") {
    const inForce = process.constraints.filter((item) => item.withdrawnAt === null);
    if (inForce.length === 0) return <span>Nenhuma Restrição registrada.</span>;
    return inForce.map((item) => (
      <span key={item.id} className="line-clamp-4">
        <KeepWords text={item.statement} />
      </span>
    ));
  }
  if (stage === "O") {
    return process.options
      .filter((option) => option.status === "accepted")
      .map((option) => (
        <span key={option.id} className={cn("line-clamp-4", option.viability === "inviable" && "text-ink-muted line-through")}>
          <KeepWords text={option.statement} />
        </span>
      ));
  }
  if (stage === "B") return <span className="line-clamp-[10]"><KeepWords text={process.chosenOptions.at(-1)?.option.statement ?? ""} /></span>;
  return null;
}
