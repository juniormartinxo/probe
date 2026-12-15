import { useState, type FormEvent } from "react";
import {
  ApiError,
  confirmSynthesis,
  newSynthesisAttempt,
  requestSynthesis,
  synthesisInForce,
  type Block,
  type ConfirmedSynthesis,
  type StagePoint,
  type SynthesisProposal,
  type SynthesisRequest,
} from "@/api";
import { AttemptList } from "@/components/attempt-list";
import { NewAttempt } from "@/components/new-attempt";
import { AiWorking, Callout } from "@/components/section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatDate } from "@/lib/format";
import { anchors } from "@/process-progress";
import { attemptProblem } from "@/refinement";

const originText = { proposal: "síntese da IA aceita como veio", corrected: "corrigida a partir da síntese da IA" } as const;

// Um Bloco está pronto para a síntese quando cada Pergunta tem resposta ou foi declarada desconhecida.
export const isBlockComplete = (block: Block) => block.questions.every((question) => question.answer || question.unknown);

// Síntese do Bloco: a IA propõe uma síntese e sugere a cobertura dos Pontos abertos; o usuário
// confirma ou corrige, e escolhe quais Pontos dá por cobertos. `onChange` recarrega o Processo.
// `awaitingStage`: o Bloco é de uma Etapa que ainda não abriu (um Bloco de Respostas herdadas), e a
// síntese espera por ela.
export function BlockSynthesis({
  processId,
  block,
  openStagePoints,
  awaitingStage,
  onChange,
}: {
  processId: string;
  block: Block;
  openStagePoints: StagePoint[];
  awaitingStage: boolean;
  onChange: () => void;
}) {
  const request = block.synthesisRequests.at(-1) ?? null;
  return (
    <div
      id={anchors.synthesis(block.number)}
      tabIndex={-1}
      className="mt-3 flex scroll-mt-44 flex-col gap-3 border-t pt-6 outline-none"
    >
      <h4 className="text-xl leading-tight font-bold">Síntese do Bloco {block.number}</h4>
      {block.inherited && !block.synthesis && (
        <p className="text-muted-foreground max-w-[72ch]">
          Respostas herdadas do Processo de origem: só valem neste Processo depois que você confirmar a síntese deste Bloco. Antes disso,
          você pode alterá-las.
        </p>
      )}
      {block.synthesis ? (
        <Confirmed synthesis={block.synthesis} />
      ) : awaitingStage ? (
        <p className="text-muted-foreground text-sm">A síntese deste Bloco fica para quando a Etapa {block.stage} abrir: é lá que ele cobre Pontos.</p>
      ) : (
        <UnconfirmedSynthesis processId={processId} block={block} request={request} openStagePoints={openStagePoints} onChange={onChange} />
      )}
      {request && <AttemptList attempts={request.attempts} />}
    </div>
  );
}

function Confirmed({ synthesis }: { synthesis: ConfirmedSynthesis }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <Badge>Confirmada</Badge>
        <span className="text-muted-foreground text-xs">
          {originText[synthesis.origin]} · {formatDate(synthesis.confirmedAt)}
        </span>
      </div>
      <p className="max-w-[72ch] text-base whitespace-pre-wrap">{synthesisInForce(synthesis)}</p>
      {synthesis.corrections.length > 0 && (
        <details className="text-muted-foreground text-xs">
          <summary className="cursor-pointer">
            Corrigida ao reconfirmar · {formatDate(synthesis.corrections.at(-1)!.correctedAt)}
          </summary>
          <ol className="mt-2 flex flex-col gap-1">
            {[synthesis.synthesis, ...synthesis.corrections.slice(0, -1).map((item) => item.synthesis)].map((text, index) => (
              <li key={index} className="whitespace-pre-wrap">
                {index === 0 ? "Texto confirmado" : `Correção ${index}`}: {text}
              </li>
            ))}
          </ol>
        </details>
      )}
      <p className="text-muted-foreground text-xs">
        {synthesis.coveredStagePoints.length > 0
          ? `Pontos que você deu por cobertos: ${synthesis.coveredStagePoints.map((point) => point.name).join(", ")}.`
          : "Você não deu nenhum Ponto por coberto com este Bloco."}
      </p>
    </div>
  );
}

function UnconfirmedSynthesis({
  processId,
  block,
  request,
  openStagePoints,
  onChange,
}: {
  processId: string;
  block: Block;
  request: SynthesisRequest | null;
  openStagePoints: StagePoint[];
  onChange: () => void;
}) {
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string>();

  async function send(action: () => Promise<SynthesisRequest>) {
    setSending(true);
    setError(undefined);
    try {
      await action();
    } catch (caught) {
      // Outra aba pode ter pedido antes; o estado recarregado mostra o que vale.
      if (!(caught instanceof ApiError && caught.status === 409)) setError("Não foi possível pedir a síntese à IA.");
    } finally {
      setSending(false);
      onChange();
    }
  }

  const ask = (label: string) => (
    <div>
      <Button disabled={sending} onClick={() => send(() => requestSynthesis(processId, block.id))}>
        {sending ? "Pedindo…" : label}
      </Button>
    </div>
  );

  let content;
  if (!request) {
    content = isBlockComplete(block) ? (
      <Callout tone="ai" className="flex-row flex-wrap items-center justify-between gap-4">
        <p className="max-w-[56ch]">
          A IA resume o que você respondeu e sugere quais Pontos as respostas já cobrem. Nada vale até você confirmar.
        </p>
        {ask("Pedir síntese do Bloco")}
      </Callout>
    ) : (
      <p className="text-muted-foreground max-w-[72ch]">
        Responda cada Pergunta, ou registre que não sabe, para a IA sintetizar o Bloco. Até a síntese ser confirmada, as
        respostas são provisórias.
      </p>
    );
  } else if (request.status === "running") {
    content = <AiWorking>A IA está sintetizando o Bloco…</AiWorking>;
  } else if (!request.proposal) {
    const last = request.attempts.at(-1)!;
    content = (
      <Callout tone="waiting">
        <p className="font-semibold">{attemptProblem(last)}</p>
        {last.message && <p className="text-muted-foreground text-xs whitespace-pre-wrap">{last.message}</p>}
        <NewAttempt
          last={last}
          open={(cli) => newSynthesisAttempt(processId, block.id, request.id, cli)}
          onChange={onChange}
        />
      </Callout>
    );
  } else if (request.proposal.outdated) {
    content = (
      <Callout tone="waiting">
        <p className="font-semibold">
          Uma resposta do Bloco mudou depois desta síntese; ela não pode mais ser confirmada. Peça uma nova síntese.
        </p>
        <p className="text-muted-foreground text-xs whitespace-pre-wrap">{request.proposal.synthesis}</p>
        {ask("Pedir nova síntese")}
      </Callout>
    );
  } else {
    content = (
      <ProposalForm
        key={request.proposal.id}
        processId={processId}
        block={block}
        proposal={request.proposal}
        openStagePoints={openStagePoints}
        onChange={onChange}
      />
    );
  }

  return (
    <>
      {content}
      {error && <p className="text-destructive text-sm">{error}</p>}
    </>
  );
}

function ProposalForm({
  processId,
  block,
  proposal,
  openStagePoints,
  onChange,
}: {
  processId: string;
  block: Block;
  proposal: SynthesisProposal;
  openStagePoints: StagePoint[];
  onChange: () => void;
}) {
  const open = new Set(openStagePoints.map((point) => point.key));
  const [text, setText] = useState(proposal.synthesis);
  // Começa com o que a IA sugeriu, entre os Pontos ainda abertos; quem decide é o usuário.
  const [covered, setCovered] = useState(
    () => new Set(proposal.coverage.filter((item) => item.covered && open.has(item.stagePoint.key)).map((item) => item.stagePoint.key)),
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  const corrected = text.trim() !== proposal.synthesis;

  function toggle(key: string, checked: boolean) {
    setCovered((current) => {
      const next = new Set(current);
      if (checked) next.add(key);
      else next.delete(key);
      return next;
    });
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(undefined);
    try {
      await confirmSynthesis(processId, block.id, {
        proposalId: proposal.id,
        synthesis: text,
        coveredStagePoints: [...covered].filter((key) => open.has(key)),
      });
    } catch (caught) {
      // O texto fica nos campos para uma nova tentativa; o estado recarregado mostra o que mudou.
      const code = caught instanceof ApiError ? caught.code : undefined;
      setError(
        code === "synthesis_outdated"
          ? "Uma resposta mudou depois desta síntese. Peça uma nova síntese."
          : code === "no_constraint_or_preference"
            ? "Para dar por coberto o Ponto das Restrições e Preferências, registre ao menos uma delas nesta Etapa."
            : "Não foi possível confirmar a síntese. O que você escreveu continua aqui; tente de novo.",
      );
    } finally {
      setSaving(false);
      onChange();
    }
  }

  const questionLabel = (questionId: string) => {
    const index = block.questions.findIndex((question) => question.id === questionId);
    return index === -1 ? "Pergunta" : `Pergunta ${index + 1}`;
  };

  return (
    <form onSubmit={submit} className="border-primary bg-cobalt-soft flex flex-col gap-5 rounded-lg border border-dashed p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Badge variant="ai">Sugestão da IA</Badge>
        <span>Confirme como veio ou corrija o texto.</span>
      </div>
      <Label htmlFor={`synthesis-${block.id}`} className="sr-only">
        Síntese do Bloco
      </Label>
      <Textarea
        id={`synthesis-${block.id}`}
        value={text}
        rows={4}
        disabled={saving}
        onChange={(event) => setText(event.target.value)}
      />

      <fieldset className="flex flex-col gap-4">
        <legend className="font-display mb-3 text-lg leading-tight font-bold">Pontos que as respostas já cobrem</legend>
        {proposal.coverage.map(({ stagePoint, covered: suggested, reason }) => {
          const id = `coverage-${block.id}-${stagePoint.key}`;
          const stillOpen = open.has(stagePoint.key);
          return (
            <div key={stagePoint.key} className="flex items-start gap-3">
              <Checkbox
                id={id}
                checked={stillOpen && covered.has(stagePoint.key)}
                disabled={saving || !stillOpen}
                onCheckedChange={(checked) => toggle(stagePoint.key, checked === true)}
              />
              <Label htmlFor={id} className="flex flex-col items-start gap-0.5 font-normal">
                <span className="font-semibold">
                  {stagePoint.name}
                  {!stillOpen && <span className="text-muted-foreground font-normal"> · já não está aberto</span>}
                </span>
                <span className="text-muted-foreground text-xs">
                  A IA sugere {suggested ? "coberto" : "ainda aberto"}: {reason}
                </span>
              </Label>
            </div>
          );
        })}
      </fieldset>

      {proposal.ambiguousAnswers.length > 0 && (
        <div className="flex flex-col gap-1">
          <p className="font-display text-lg leading-tight font-bold">Respostas que a IA achou ambíguas</p>
          <ul className="list-disc pl-5">
            {proposal.ambiguousAnswers.map((item) => (
              <li key={item.questionId}>
                {questionLabel(item.questionId)}: {item.reason}
              </li>
            ))}
          </ul>
          <p className="text-muted-foreground">Um Bloco novo pode reformular essas Perguntas.</p>
        </div>
      )}

      {error && <p className="text-destructive text-sm">{error}</p>}
      <div className="flex justify-end">
        <Button type="submit" disabled={saving || text.trim() === ""}>
          {saving ? "Confirmando e avaliando conflitos…" : corrected ? "Confirmar síntese corrigida" : "Confirmar síntese"}
        </Button>
      </div>
    </form>
  );
}
