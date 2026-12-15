import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowDownIcon, DownloadIcon, TriangleAlertIcon } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router";
import {
  ApiError,
  downloadReport,
  getFinalization,
  getProcess,
  reconsiderProcess,
  requestRefinement,
  spinOffProcess,
  type Finalization,
  type ProcessDetail,
  type ReportFormat,
  type Stage,
} from "@/api";
import { SettingsLink, TopBar } from "@/components/app-shell";
import { DecisionBoard } from "@/components/decision-board";
import { FinalReviewSection } from "@/components/final-review";
import { LoadError } from "@/components/load-error";
import { ProblemStatementSection } from "@/components/problem-statement-section";
import { describeAnswer } from "@/components/questionnaire";
import { DecisionSummaryContent, ReportView } from "@/components/report-view";
import { StepSection } from "@/components/section";
import { StageColumns } from "@/components/stage-columns";
import { StageAttention, StageSection } from "@/components/stage-section";
import { UnderstandingPanel } from "@/components/understanding-panel";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { formatDate } from "@/lib/format";
import { derivationText, statusName } from "@/stages";

const POLL_INTERVAL_MS = 1_500;
// Com a atualização falhando, a página tenta de novo sozinha, mais devagar.
const RETRY_INTERVAL_MS = 10_000;

type State =
  | { kind: "loading" }
  // `stale`: a última atualização falhou, e a tela pode não mostrar o estado atual do Processo.
  | { kind: "loaded"; process: ProcessDetail; stale: boolean }
  | { kind: "not-found" }
  | { kind: "error" };

// Outro Processo é outra página: a troca de `:id` começa do zero, sem nada do Processo anterior.
export function ProcessPage() {
  const { id = "" } = useParams();
  return <ProcessView key={id} id={id} />;
}

function ProcessView({ id }: { id: string }) {
  const [state, setState] = useState<State>({ kind: "loading" });
  // Cargas se cruzam (o polling, a recarga depois de uma ação): cada uma leva o seu número de ordem, e
  // uma resposta só vale se for mais nova que a última aplicada. A que chega atrasada é descartada.
  const requests = useRef({ issued: 0, applied: 0 });

  const load = useCallback(() => {
    const request = ++requests.current.issued;
    const apply = (next: (current: State) => State) => {
      if (request <= requests.current.applied) return;
      requests.current.applied = request;
      setState(next);
    };
    return getProcess(id).then(
      (process) => apply(() => ({ kind: "loaded", process, stale: false })),
      (error: unknown) =>
        // Uma recarga que falha não esconde o Processo já carregado (nem o que está nos campos): só avisa.
        apply((current) =>
          current.kind === "loaded"
            ? { ...current, stale: true }
            : { kind: error instanceof ApiError && error.status === 404 ? "not-found" : "error" },
        ),
    );
  }, [id]);

  useEffect(() => {
    const pending = requests.current;
    load();
    // Ao sair da página, as respostas ainda em voo não valem mais.
    return () => {
      pending.applied = pending.issued;
    };
  }, [load]);

  const retry = () => {
    setState({ kind: "loading" });
    load();
  };

  // Enquanto a IA trabalha, o Processo é recarregado até a tentativa terminar.
  const running =
    state.kind === "loaded" &&
    (state.process.refinement?.status === "running" ||
      state.process.blockRequests.at(-1)?.status === "running" ||
      state.process.blocks.some((block) => block.synthesisRequests.at(-1)?.status === "running") ||
      state.process.optionProposals.at(-1)?.status === "running" ||
      state.process.recommendations.at(-1)?.status === "running" ||
      state.process.pendencies.some((pendency) => pendency.conflict?.resolutionQuestion?.status === "running"));
  const stale = state.kind === "loaded" && state.stale;
  const polling = running || stale;
  // Cada recarga espera a resposta da anterior: com o backend lento, os pedidos não se empilham.
  useEffect(() => {
    if (!polling) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      timer = setTimeout(() => load().then(() => active && schedule()), stale ? RETRY_INTERVAL_MS : POLL_INTERVAL_MS);
    };
    schedule();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [polling, stale, load]);

  const process = state.kind === "loaded" ? state.process : null;
  return (
    <>
      <TopBar here={process ? (process.problemStatement?.statement ?? process.originalDescription) : "Processo"}>
        {process?.status === "open" && <UnderstandingPanel processId={process.id} />}
        <SettingsLink />
      </TopBar>
      <main>
        {state.kind === "loading" && <LoadingColumns />}
        {state.kind === "not-found" && (
          <div className="flex flex-col items-start gap-3 px-4 py-10 sm:px-6">
            <p className="text-lg">Processo não encontrado.</p>
            <Button asChild variant="outline" size="sm">
              <Link to="/">Ver os Processos</Link>
            </Button>
          </div>
        )}
        {state.kind === "error" && (
          <LoadError className="px-4 py-10 text-lg sm:px-6" onRetry={retry}>
            Não foi possível carregar o Processo.
          </LoadError>
        )}
        {process &&
          (process.status === "finalized" ? <FinalizedReport process={process} /> : <OpenProcess process={process} onChange={load} />)}
        {stale && <StaleNotice onRetry={load} />}
      </main>
    </>
  );
}

// A atualização falhou com o Processo na tela: o aviso fica à vista em qualquer ponto da página, sem
// tirar nada do lugar.
function StaleNotice({ onRetry }: { onRetry: () => Promise<unknown> }) {
  const [retrying, setRetrying] = useState(false);
  const retry = () => {
    setRetrying(true);
    onRetry().then(() => setRetrying(false));
  };
  return (
    <div className="border-amber/50 bg-amber-soft sticky bottom-0 z-20 flex flex-wrap items-center gap-x-4 gap-y-2 border-t px-4 py-3 text-sm sm:px-6">
      <TriangleAlertIcon aria-hidden className="text-amber-ink size-5 shrink-0" />
      <p role="alert" className="min-w-0 flex-1 basis-64">
        <span className="font-semibold">Não foi possível atualizar o Processo.</span> A tela pode estar desatualizada; o que você escreveu
        continua nos campos.
      </p>
      <Button variant="outline" size="sm" disabled={retrying} onClick={retry}>
        {retrying ? "Atualizando…" : "Tentar de novo"}
      </Button>
    </div>
  );
}

function LoadingColumns() {
  return (
    <div className="flex gap-3 p-4 sm:p-6">
      <p role="status" className="sr-only">
        Carregando…
      </p>
      <Skeleton className="hidden h-[70svh] w-40 lg:block" />
      <Skeleton className="h-[70svh] flex-1" />
      <Skeleton className="hidden h-[70svh] w-40 lg:block" />
    </div>
  );
}

function CreatedAt({ process }: { process: ProcessDetail }) {
  return (
    <p className="text-muted-foreground text-xs">
      Criado em {formatDate(process.createdAt)} · {statusName(process.status)}
      {process.finalizedAt && ` em ${formatDate(process.finalizedAt)}`}
    </p>
  );
}

// Num Processo derivado, de qual Processo finalizado ele veio.
function DerivedFrom({ process }: { process: ProcessDetail }) {
  const { derivation } = process;
  if (!derivation) return null;
  return (
    <p className="text-muted-foreground text-xs">
      <span className="text-foreground font-semibold">{derivationText[derivation.kind]}</span> do{" "}
      <Link to={`/processes/${derivation.originProcessId}`} className="text-primary underline">
        Processo finalizado em {formatDate(derivation.originFinalizedAt)}
      </Link>
      , que continua como foi finalizado.
    </p>
  );
}

// O relatório congelado pela Finalização: a Decisão de relance nas cinco colunas e, abaixo, o relatório
// inteiro. O Processo finalizado é somente leitura.
function FinalizedReport({ process }: { process: ProcessDetail }) {
  const processId = process.id;
  const [finalization, setFinalization] = useState<Finalization | "error">();
  // Cada "tentar de novo" é uma carga nova.
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let current = true;
    getFinalization(processId).then(
      (loaded) => current && setFinalization(loaded),
      () => current && setFinalization("error"),
    );
    return () => {
      current = false;
    };
  }, [processId, attempt]);
  if (finalization === undefined) return <LoadingColumns />;
  if (finalization === "error") {
    const retry = () => {
      setFinalization(undefined);
      setAttempt((current) => current + 1);
    };
    return (
      <LoadError className="px-4 py-10 text-lg sm:px-6" onRetry={retry}>
        Não foi possível carregar o relatório.
      </LoadError>
    );
  }
  return (
    <>
      <DecisionBoard report={finalization.report} />
      <div className="bg-card">
        <div className="mx-auto flex max-w-[76rem] flex-col gap-12 px-4 py-10 sm:px-8 lg:py-14">
          <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
            <div className="flex flex-col gap-1.5">
              <h1 className="text-4xl leading-none font-extrabold">Relatório da Decisão</h1>
              <p className="text-muted-foreground text-sm">Finalizado em {formatDate(finalization.finalizedAt)}. Somente leitura.</p>
              <DerivedFrom process={process} />
            </div>
            <div className="flex flex-wrap items-start gap-2">
              <ReportExports processId={processId} />
              <Button asChild variant="ghost">
                <a href="#derivar">
                  Reconsiderar ou desdobrar
                  <ArrowDownIcon aria-hidden />
                </a>
              </Button>
            </div>
          </header>
          <ReportView report={finalization.report} index />
          <div id="derivar" className="grid scroll-mt-24 gap-x-12 gap-y-9 border-t pt-10 md:grid-cols-2">
            <Reconsider processId={processId} />
            <SpinOff process={process} />
          </div>
        </div>
      </div>
    </>
  );
}

const reportFormats: { format: ReportFormat; label: string }[] = [
  { format: "md", label: "Exportar Markdown" },
  { format: "pdf", label: "Exportar PDF" },
];

// Cada clique gera o arquivo de novo a partir do relatório congelado, sem mudá-lo: uma falha só pede
// outra tentativa.
function ReportExports({ processId }: { processId: string }) {
  const [exporting, setExporting] = useState<ReportFormat>();
  const [failed, setFailed] = useState(false);
  const exportReport = (format: ReportFormat) => {
    setExporting(format);
    setFailed(false);
    downloadReport(processId, format).then(
      () => setExporting(undefined),
      () => {
        setExporting(undefined);
        setFailed(true);
      },
    );
  };
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        {reportFormats.map(({ format, label }) => (
          <Button key={format} variant="outline" disabled={exporting !== undefined} onClick={() => exportReport(format)}>
            <DownloadIcon aria-hidden />
            {exporting === format ? "Gerando…" : label}
          </Button>
        ))}
      </div>
      {failed && (
        <p role="alert" className="text-destructive text-sm">
          Não foi possível gerar o arquivo. Tente de novo.
        </p>
      )}
    </div>
  );
}

// A Reconsideração abre um Processo novo com a cópia deste: as respostas, as Confirmações, a Escolha e o
// plano valem lá até você mudá-los. Este continua como foi finalizado.
function Reconsider({ processId }: { processId: string }) {
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);
  const [failed, setFailed] = useState(false);
  const reconsider = () => {
    setCreating(true);
    setFailed(false);
    reconsiderProcess(processId).then(
      (process) => navigate(`/processes/${process.id}`),
      () => {
        setCreating(false);
        setFailed(true);
      },
    );
  };
  return (
    <div className="flex flex-col gap-4 text-sm">
      <p className="max-w-[60ch]">
        Para revisar esta Decisão, abra uma Reconsideração: um Processo novo que herda as respostas, as Confirmações, a Escolha e o plano.
        Cada mudança passa pela Avaliação de impacto; este Processo fica como está.
      </p>
      <Button variant="outline" className="mt-auto self-start" disabled={creating} onClick={reconsider}>
        {creating ? "Abrindo…" : "Reconsiderar a Decisão"}
      </Button>
      {failed && (
        <p role="alert" className="text-destructive">
          Não foi possível abrir a Reconsideração. Tente de novo.
        </p>
      )}
    </div>
  );
}

// O Desdobramento abre um Processo novo que estabelece um problema novo: você o descreve e escolhe quais
// respostas deste herdar. Elas chegam como Respostas herdadas e só valem lá depois de reconfirmadas; a
// Decisão deste Processo vai junto só como contexto. Este continua como foi finalizado.
function SpinOff({ process }: { process: ProcessDetail }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [description, setDescription] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [creating, setCreating] = useState(false);
  const [failed, setFailed] = useState(false);
  // As respostas que valiam na Finalização: as confirmadas, uma por Pergunta.
  const answers = process.blocks.flatMap((block) =>
    block.questions.flatMap((question, index) =>
      question.answer?.current.confirmed ? [{ block, question, index, version: question.answer.current }] : [],
    ),
  );
  const toggle = (versionId: string, checked: boolean) =>
    setSelected((current) => {
      const next = new Set(current);
      if (checked) next.add(versionId);
      else next.delete(versionId);
      return next;
    });

  // Cancelar descarta o que foi preenchido: reaberto, o formulário começa limpo.
  const cancel = () => {
    setOpen(false);
    setDescription("");
    setSelected(new Set());
    setFailed(false);
  };

  async function submit(event: FormEvent) {
    event.preventDefault();
    setCreating(true);
    setFailed(false);
    try {
      const spinoff = await spinOffProcess(process.id, description, [...selected]);
      // Como em qualquer Processo, a IA já começa a propor um enunciado; se o pedido falhar, a página
      // do Desdobramento oferece pedir de novo.
      await requestRefinement(spinoff.id).catch(() => undefined);
      navigate(`/processes/${spinoff.id}`);
    } catch {
      // O texto e a seleção ficam para uma nova tentativa.
      setCreating(false);
      setFailed(true);
    }
  }

  if (!open) {
    return (
      <div className="flex flex-col gap-4 text-sm">
        <p className="max-w-[60ch]">
          Para estabelecer um problema novo a partir desta Decisão, abra um Desdobramento: você escolhe quais respostas herdar, e elas só valem lá
          depois de reconfirmadas. Este Processo fica como está.
        </p>
        <Button variant="outline" className="mt-auto self-start" onClick={() => setOpen(true)}>
          Desdobrar em um problema novo
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="bg-background col-span-full flex flex-col gap-6 rounded-lg p-5 text-sm sm:p-7">
      <div className="flex flex-col gap-2">
        <Label htmlFor="spinoff-description">Descreva o problema novo com suas palavras</Label>
        <Textarea id="spinoff-description" value={description} rows={4} disabled={creating} onChange={(event) => setDescription(event.target.value)} />
      </div>
      <fieldset className="flex flex-col gap-3">
        <legend className="font-display mb-2 text-xl leading-tight font-bold">Respostas a herdar</legend>
        <p className="text-muted-foreground max-w-[72ch]">
          Chegam como Respostas herdadas, provisórias até você confirmar a síntese do Bloco delas. A Decisão deste Processo vai junto só
          como contexto, nunca como resposta.
        </p>
        {answers.length === 0 && <p className="text-muted-foreground">Este Processo não tem respostas confirmadas.</p>}
        <ul className="divide-y border-y">
          {answers.map(({ block, question, index, version }) => {
            const id = `inherit-${version.id}`;
            return (
              <li key={version.id} className="flex items-start gap-3 py-3">
                <Checkbox
                  id={id}
                  checked={selected.has(version.id)}
                  disabled={creating}
                  onCheckedChange={(checked) => toggle(version.id, checked === true)}
                />
                <Label htmlFor={id} className="flex flex-col items-start gap-0.5 font-normal">
                  <span className="text-muted-foreground">
                    Etapa {block.stage} · {block.number}.{index + 1} {question.wording}
                  </span>
                  <span className="font-semibold whitespace-pre-wrap">{describeAnswer(question, version)}</span>
                </Label>
              </li>
            );
          })}
        </ul>
      </fieldset>
      {failed && (
        <p role="alert" className="text-destructive">
          Não foi possível abrir o Desdobramento. Seu texto e a seleção continuam aqui; tente de novo.
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" disabled={creating} onClick={cancel}>
          Cancelar
        </Button>
        <Button type="submit" disabled={creating || description.trim() === ""}>
          {creating ? "Abrindo…" : "Abrir Desdobramento"}
        </Button>
      </div>
    </form>
  );
}

// Num Desdobramento, a Decisão da origem, só como contexto, e as Respostas herdadas que ainda esperam
// reconfirmação.
function OriginDecision({ process }: { process: ProcessDetail }) {
  const { derivation } = process;
  if (derivation?.kind !== "spinoff") return null;
  const awaiting = process.blocks
    .filter((block) => block.inherited && !block.synthesis)
    .reduce((count, block) => count + block.questions.length, 0);
  return (
    <StepSection title="Decisão da origem" description="Só como contexto: não é resposta, Escolha nem plano deste Processo.">
      <div className="flex max-w-[76ch] flex-col gap-3">
        <DecisionSummaryContent summary={derivation.originDecision} />
      </div>
      {awaiting > 0 && (
        <p className="text-muted-foreground max-w-[72ch]">
          {awaiting === 1 ? "1 Resposta herdada aguarda" : `${awaiting} Respostas herdadas aguardam`} reconfirmação: valem depois da
          Confirmação da síntese do Bloco delas, na Etapa de cada uma.
        </p>
      )}
    </StepSection>
  );
}

function OriginalDescription({ process }: { process: ProcessDetail }) {
  return (
    <details className="border-t pt-6 text-sm">
      <summary className="font-semibold">Descrição original</summary>
      <div className="flex flex-col gap-3 pt-4 pl-5">
        <p className="max-w-[72ch] whitespace-pre-wrap">{process.originalDescription}</p>
        <CreatedAt process={process} />
      </div>
    </details>
  );
}

function OpenProcess({ process, onChange }: { process: ProcessDetail; onChange: () => void }) {
  const confirmed = process.problemStatement !== null;

  const renderPanel = (stage: Stage) => {
    const current = stage === process.currentStage;
    const work = confirmed && <StageSection key="work" process={process} stage={stage} onChange={onChange} />;
    const statement = stage === "P" && <ProblemStatementSection key="statement" process={process} onChange={onChange} />;
    return [
      confirmed && current && <StageAttention key="attention" process={process} onChange={onChange} />,
      // A Revisão final é o que falta: vem antes do que ela resume.
      stage === "E" && process.readyForFinalReview && <FinalReviewSection key="final-review" process={process} onChange={onChange} />,
      // Na Etapa P atual, o enunciado já confirmado é consulta: o trabalho da Etapa vem antes.
      ...(confirmed && current ? [work, statement] : [statement, work]),
      stage === "P" && <OriginalDescription key="description" process={process} />,
      stage === "P" && <OriginDecision key="origin" process={process} />,
    ];
  };

  return (
    <>
      <h1 className="sr-only">Processo</h1>
      {process.derivation && (
        <div className="border-b px-4 py-2.5 sm:px-6">
          <DerivedFrom process={process} />
        </div>
      )}
      <StageColumns process={process} renderPanel={renderPanel} />
    </>
  );
}
