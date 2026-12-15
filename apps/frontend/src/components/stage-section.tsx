import { Fragment, useState, type FormEvent, type ReactNode } from "react";
import { CheckIcon, CircleIcon, MinusIcon } from "lucide-react";
import {
  ApiError,
  declareInapplicable,
  newBlockAttempt,
  recordAbsence,
  requestBlock,
  type BlockRequest,
  type ProcessDetail,
  type Stage,
  type StagePointState,
  type StagePointStatus,
} from "@/api";
import { AttemptList } from "@/components/attempt-list";
import { NewAttempt } from "@/components/new-attempt";
import { Balancing } from "@/components/balancing";
import { BlockSynthesis } from "@/components/block-synthesis";
import { Conflicts } from "@/components/conflicts";
import { ExecutionPlan } from "@/components/execution-plan";
import { ConstraintsAndPreferences } from "@/components/constraints-and-preferences";
import { Options } from "@/components/options";
import { Questionnaire } from "@/components/questionnaire";
import { Reassessments } from "@/components/reassessments";
import { AiWorking, Callout, StepSection } from "@/components/section";
import { ConfirmedStage, StageConfirmationPanel } from "@/components/stage-confirmation";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { anchors, currentBlockRequest, nextStep } from "@/process-progress";
import { attemptProblem } from "@/refinement";
import { stagePointStatusText, stages } from "@/stages";

// O que pede a decisão do usuário e bloqueia a Confirmação: o que precisa ser revisto, as respostas em
// conflito e as Pendências. Vem antes de tudo na coluna da Etapa atual, qualquer que seja a Etapa das
// respostas envolvidas.
export function StageAttention({ process, onChange }: { process: ProcessDetail; onChange: () => void }) {
  return (
    <>
      <Reassessments process={process} onChange={onChange} />
      <Conflicts process={process} onChange={onChange} />
      <OpenPendencies process={process} />
    </>
  );
}

// O trabalho de uma Etapa: na atual, os Pontos (abertos, cobertos, inaplicáveis ou com a ausência
// registrada), o pedido de Perguntas e a Confirmação; em qualquer uma já aberta, o que é próprio dela
// (as Restrições e Preferências, as Opções, o Balanceamento ou o Plano de execução) e os Blocos de
// Perguntas da IA, cada um com a sua síntese. Só aparece depois da Confirmação do enunciado.
// `onChange` recarrega o Processo depois de cada ação.
export function StageSection({ process, stage, onChange }: { process: ProcessDetail; stage: Stage; onChange: () => void }) {
  const current = stage === process.currentStage;
  const blockRequest = current ? currentBlockRequest(process) : null;
  const stageBlocks = process.blocks.filter((block) => block.stage === stage).toSorted((a, b) => a.number - b.number);
  const generating = blockRequest?.status === "running";
  const hasOpenPoints = process.openStagePoints.length > 0;
  // Um Bloco novo só cabe enquanto há Pontos abertos: por uma nova tentativa, quando a última
  // solicitação da Etapa não trouxe Bloco, ou por outra solicitação, quando todo Bloco da Etapa tem a
  // síntese confirmada. Sem Ponto aberto, a solicitação que não trouxe Bloco fica como terminou.
  const pendingRequest = blockRequest !== null && blockRequest.status !== "completed" && (generating || hasOpenPoints);
  const canAskNewBlock = current && stageBlocks.every((block) => block.synthesis !== null) && hasOpenPoints;

  const points = <StagePoints key="points" processId={process.id} points={process.stagePoints} onChange={onChange} />;
  const work: Part = {
    key: "work",
    anchors: [anchors.suggestions, anchors.viability, anchors.choice, anchors.plan],
    content: (
      <>
        {stage === "R" && <ConstraintsAndPreferences process={process} onChange={onChange} />}
        {stage === "O" && <Options process={process} onChange={onChange} />}
        {stage === "B" && <Balancing process={process} onChange={onChange} />}
        {stage === "E" && <ExecutionPlan process={process} onChange={onChange} />}
      </>
    ),
  };
  const blocks: Part[] = stageBlocks.map((block) => ({
    key: block.id,
    anchors: [anchors.block(block.number), anchors.synthesis(block.number)],
    content: (
      <StepSection
        id={anchors.block(block.number)}
        title={`Bloco ${block.number}`}
        description={block.inherited ? "Respostas herdadas" : undefined}
      >
        <Questionnaire
          processId={process.id}
          block={block}
          underReassessment={new Set(process.reassessments.map((reassessment) => reassessment.question.id))}
          impactAssessments={process.impactAssessments}
          onChange={onChange}
        />
        <BlockSynthesis
          processId={process.id}
          block={block}
          openStagePoints={process.openStagePoints}
          awaitingStage={stageIndex(block.stage) > stageIndex(process.currentStage)}
          onChange={onChange}
        />
      </StepSection>
    ),
  }));

  if (!current) {
    return (
      <>
        <ConfirmedStage key="confirmed" process={process} stage={stage} />
        {[work, ...blocks].map((part) => (
          <Fragment key={part.key}>{part.content}</Fragment>
        ))}
      </>
    );
  }

  const request: Part | null = (pendingRequest || canAskNewBlock || blockRequest) && {
    key: "request",
    anchors: [anchors.request],
    content: (
      <div id={anchors.request} tabIndex={-1} className="flex scroll-mt-44 flex-col gap-3 outline-none">
        {(pendingRequest || canAskNewBlock) && (
          <BlockRequestStatus
            processId={process.id}
            blockRequest={pendingRequest ? blockRequest : null}
            first={stageBlocks.length === 0}
            onChange={onChange}
          />
        )}
        {blockRequest && <AttemptList attempts={blockRequest.attempts} />}
      </div>
    ),
  };
  // A Confirmação só espera o Bloco que a IA ainda está gerando; a solicitação que não trouxe Bloco não
  // a segura.
  const confirmation: Part | null = !hasOpenPoints && !generating && !process.readyForFinalReview
    ? {
        key: "confirmation",
        anchors: [anchors.confirmation],
        content: <StageConfirmationPanel process={process} onChange={onChange} />,
      }
    : null;

  // O que o próximo passo pede vem primeiro; os Pontos, logo depois; o resto, na ordem da Etapa. As
  // chaves mantêm montado o que muda de lugar: nada do que está nos campos se perde.
  const parts = [work, ...blocks, request, confirmation].filter((part) => part !== null);
  const target = generating ? anchors.request : nextStep(process)?.target;
  const first = parts.find((part) => target !== undefined && part.anchors.includes(target));
  return (
    <>
      {[
        first && <Fragment key={first.key}>{first.content}</Fragment>,
        points,
        ...parts.filter((part) => part !== first).map((part) => <Fragment key={part.key}>{part.content}</Fragment>),
      ]}
    </>
  );
}

// Uma parte da coluna e as âncoras do próximo passo que ficam nela.
type Part = { key: string; anchors: string[]; content: ReactNode };

const stageIndex = (stage: Stage) => stages.findIndex((item) => item.stage === stage);

function StagePoints({
  processId,
  points,
  onChange,
}: {
  processId: string;
  points: StagePointState[];
  onChange: () => void;
}) {
  const open = points.filter((point) => point.status === "open");
  return (
    <StepSection
      title={
        <span>
          Pontos da Etapa{" "}
          <span className="text-muted-foreground text-base font-semibold">
            · {open.length === 0 ? "nenhum aberto" : `${open.length} ainda ${open.length === 1 ? "aberto" : "abertos"}`}
          </span>
        </span>
      }
    >
      <ul className="divide-y border-t">
        {points.map((point) => (
          <StagePointItem key={point.key} processId={processId} point={point} onChange={onChange} />
        ))}
      </ul>
    </StepSection>
  );
}

const pointIcon: Record<StagePointStatus, { icon: typeof CheckIcon; className: string }> = {
  open: { icon: CircleIcon, className: "text-input" },
  covered: { icon: CheckIcon, className: "text-moss" },
  chosen: { icon: CheckIcon, className: "text-moss" },
  planned: { icon: CheckIcon, className: "text-moss" },
  absent: { icon: MinusIcon, className: "text-muted-foreground" },
  inapplicable: { icon: MinusIcon, className: "text-muted-foreground" },
};

function StagePointItem({ processId, point, onChange }: { processId: string; point: StagePointState; onChange: () => void }) {
  const [declaring, setDeclaring] = useState(false);
  const [confirmingAbsence, setConfirmingAbsence] = useState(false);
  const [justification, setJustification] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();

  async function submit(event: FormEvent) {
    event.preventDefault();
    await close(
      () => declareInapplicable(processId, point.key, justification),
      "Não foi possível declarar o Ponto inaplicável. A justificativa continua aqui; tente de novo.",
    );
  }

  async function close(action: () => Promise<unknown>, failure: string) {
    setSaving(true);
    setError(undefined);
    try {
      await action();
      setDeclaring(false);
      setConfirmingAbsence(false);
    } catch (caught) {
      setError(caught instanceof ApiError && caught.code === "stage_point_closed" ? "Este Ponto já não está aberto." : failure);
    } finally {
      setSaving(false);
      onChange();
    }
  }

  const { icon: Icon, className: iconColor } = pointIcon[point.status];

  return (
    <li className="flex flex-col gap-2 py-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Icon aria-hidden className={cn("size-5 shrink-0", iconColor)} strokeWidth={2.25} />
        <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3">
          <span title={point.description} className="font-semibold">
            {point.name}
          </span>
          <span className="text-muted-foreground text-xs">{stagePointStatusText[point.status]}</span>
        </span>
        {point.status === "open" && !point.coveredByChoice && !point.coveredByPlan && !declaring && !confirmingAbsence && (
          <div className="-my-1 ml-auto flex flex-wrap gap-1">
            {point.absence && (
              <Button
                variant="ghost"
                size="sm"
                disabled={saving}
                title="A ausência registrada conta como cobertura do Ponto."
                onClick={() => setConfirmingAbsence(true)}
              >
                {point.absence}
              </Button>
            )}
            <Button variant="ghost" size="sm" disabled={saving} onClick={() => setDeclaring(true)}>
              Declarar inaplicável
            </Button>
          </div>
        )}
      </div>
      {confirmingAbsence && (
        <div className="flex flex-col gap-2">
          <p className="text-xs">
            Registrar “{point.absence}” para este Ponto? A ausência conta como cobertura e não pode ser desfeita.
          </p>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" disabled={saving} onClick={() => setConfirmingAbsence(false)}>
              Cancelar
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={saving}
              onClick={() => close(() => recordAbsence(processId, point.key), "Não foi possível registrar a ausência; tente de novo.")}
            >
              {saving ? "Registrando…" : "Confirmar"}
            </Button>
          </div>
        </div>
      )}
      {point.status === "absent" && <p className="text-muted-foreground pl-8 text-xs">{point.absence}</p>}
      {point.coveredByChoice && point.status === "open" && (
        <p className="text-muted-foreground pl-8 text-xs">Só a Escolha cobre este Ponto: registre-a, com o motivo de cada descarte, no Balanceamento.</p>
      )}
      {point.coveredByPlan && point.status === "open" && (
        <p className="text-muted-foreground pl-8 text-xs">Só o elemento do plano de execução cobre este Ponto: escreva-o no Plano de execução.</p>
      )}
      {!declaring && error && <p className="text-destructive text-xs">{error}</p>}
      {point.status === "inapplicable" && (
        <p className="text-muted-foreground pl-8 text-xs whitespace-pre-wrap">Justificativa: {point.justification}</p>
      )}
      {declaring && (
        <form onSubmit={submit} className="flex flex-col gap-2">
          <Label htmlFor={`inapplicable-${point.key}`} className="text-xs font-normal">
            Por que este Ponto não se aplica ao seu caso? A justificativa é obrigatória.
          </Label>
          <Textarea
            id={`inapplicable-${point.key}`}
            value={justification}
            rows={2}
            disabled={saving}
            onChange={(event) => setJustification(event.target.value)}
          />
          {error && <p className="text-destructive text-xs">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" disabled={saving} onClick={() => setDeclaring(false)}>
              Cancelar
            </Button>
            <Button type="submit" size="sm" disabled={saving || justification.trim() === ""}>
              {saving ? "Salvando…" : "Declarar inaplicável"}
            </Button>
          </div>
        </form>
      )}
    </li>
  );
}

function OpenPendencies({ process }: { process: ProcessDetail }) {
  // As de reavaliação aparecem com o que precisa ser revisto; as de conflito, com as respostas em conflito.
  const open = process.pendencies.filter((pendency) => pendency.resolvedAt === null && pendency.reason === "unknown_information");
  if (open.length === 0) return null;
  return (
    <StepSection attention title="Pendências">
      <ul className="flex flex-col gap-2">
        {open.map((pendency) => {
          // A de informação desconhecida sempre fica numa Pergunta.
          const question = pendency.question!;
          return (
            <li key={pendency.id}>
              <span className="font-medium">Informação desconhecida</span> · Pergunta {question.number} do Bloco{" "}
              {question.blockNumber}: {question.wording}
            </li>
          );
        })}
      </ul>
      <p className="text-muted-foreground">Se souber a informação depois, responda a Pergunta e a Pendência se resolve.</p>
    </StepSection>
  );
}

function BlockRequestStatus({
  processId,
  blockRequest,
  first,
  onChange,
}: {
  processId: string;
  // A solicitação que ainda não trouxe Bloco; null quando cabe pedir um Bloco novo.
  blockRequest: BlockRequest | null;
  first: boolean;
  onChange: () => void;
}) {
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string>();

  async function send(action: () => Promise<BlockRequest>) {
    setSending(true);
    setError(undefined);
    try {
      await action();
    } catch (caught) {
      // Outra aba pode ter pedido antes; o estado recarregado mostra o que vale.
      if (!(caught instanceof ApiError && caught.status === 409)) setError("Não foi possível pedir as Perguntas à IA.");
    } finally {
      setSending(false);
      onChange();
    }
  }

  if (!blockRequest) {
    return (
      <Callout tone="ai" className="flex-row flex-wrap items-center justify-between gap-4">
        <p className="max-w-[56ch]">
          {first
            ? "A IA formula Perguntas sobre o seu caso para cobrir os Pontos desta Etapa."
            : "Ainda há Pontos abertos. A IA formula um Bloco novo para eles, sem repetir o que você já respondeu."}
        </p>
        <Button disabled={sending} onClick={() => send(() => requestBlock(processId))}>
          {sending ? "Pedindo…" : first ? "Gerar Perguntas" : "Gerar novo Bloco"}
        </Button>
        {error && <p className="text-destructive w-full text-sm">{error}</p>}
      </Callout>
    );
  }

  if (blockRequest.status === "running") return <AiWorking>A IA está formulando as Perguntas…</AiWorking>;

  const last = blockRequest.attempts.at(-1)!;
  return (
    <Callout tone="waiting">
      <p className="font-semibold">{attemptProblem(last)}</p>
      {last.message && <p className="text-muted-foreground text-xs whitespace-pre-wrap">{last.message}</p>}
      <p className="text-muted-foreground text-xs">Seu progresso continua salvo. Você pode tentar de novo, com a mesma CLI ou outra.</p>
      <NewAttempt last={last} open={(cli) => newBlockAttempt(processId, blockRequest.id, cli)} onChange={onChange} />
    </Callout>
  );
}
