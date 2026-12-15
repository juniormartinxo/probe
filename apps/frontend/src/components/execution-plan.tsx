import { useState, type FormEvent } from "react";
import {
  ApiError,
  assessExecutionPlan,
  keepPlanElement,
  recordPlanElement,
  type AssessmentChoice,
  type ExecutionPlanElement,
  type PlanAssessment,
  type ProcessDetail,
} from "@/api";
import { assessmentProblem, assessorName } from "@/assessor";
import { DistributionBar } from "@/components/distribution-bar";
import { StepSection } from "@/components/section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { anchors } from "@/process-progress";

const choiceText: Record<AssessmentChoice, string> = {
  yes: "compatível",
  no: "incompatível",
  insufficient: "informação insuficiente",
};

const errorText: Record<string, string> = {
  stage_not_current: "O Processo ainda não chegou à Etapa E.",
  unknown_assessment: "Há uma Avaliação mais recente do que a que você viu. Confira-a antes de decidir.",
  justification_required: "Diga por que mantém o elemento contra a Avaliação.",
  plan_element_decided: "Este elemento já está decidido.",
  assessment_required: "Este elemento não tem Avaliação sobre a Escolha em vigor (ela pode ter mudado em outra aba). Peça uma nova.",
  plan_element_not_recorded: "Escreva o elemento antes de decidir sobre ele.",
};

const percent = (value: number) => `${Math.round(value * 100)}%`;

// A ação do usuário, com o erro que ela devolver traduzido; recarrega o Processo no fim.
function useAction(onChange: () => void) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  async function act(action: () => Promise<unknown>, failure: string): Promise<boolean> {
    setSaving(true);
    setError(undefined);
    try {
      await action();
      return true;
    } catch (caught) {
      setError((caught instanceof ApiError && caught.code && errorText[caught.code]) || failure);
      return false;
    } finally {
      setSaving(false);
      onChange();
    }
  }
  return { saving, error, act };
}

// Plano de execução (Etapa E): o primeiro passo concreto, como reconhecer sucesso e o plano B, que
// você escreve. Cada elemento cobre o seu Ponto, e o avaliador julga se ele é compatível com a Escolha em
// vigor; a Avaliação informa, e quem decide é você.
export function ExecutionPlan({ process, onChange }: { process: ProcessDetail; onChange: () => void }) {
  if (process.currentStage !== "E") return null;
  const editable = process.status === "open";
  const chosen = process.chosenOptions.at(-1) ?? null;
  return (
    <StepSection
      id={anchors.plan}
      title="Plano de execução"
      description={
        <>
          Escreva o primeiro passo concreto, como você vai reconhecer que deu certo e o plano B; os três são obrigatórios para confirmar
          a Etapa E. O avaliador julga se cada um é compatível com a Escolha{chosen ? ` (“${chosen.option.statement}”)` : ""}.
        </>
      }
    >
      <ul className={cn("divide-y border-t", process.readyForFinalReview && "border-b")}>
        {process.executionPlan.map((element) => (
          <PlanElement key={element.key} processId={process.id} element={element} editable={editable} onChange={onChange} />
        ))}
      </ul>
      {process.readyForFinalReview && (
        <p className="max-w-[72ch]">
          A Etapa E está confirmada: confira a Revisão final. Até finalizar, o plano e a Escolha ainda podem ser revistos; uma
          Escolha nova pede outra Avaliação de cada elemento.
        </p>
      )}
    </StepSection>
  );
}

function PlanElement({
  processId,
  element,
  editable,
  onChange,
}: {
  processId: string;
  element: ExecutionPlanElement;
  editable: boolean;
  onChange: () => void;
}) {
  const [writing, setWriting] = useState(false);
  const [text, setText] = useState("");
  const { saving, error, act } = useAction(onChange);

  function startWriting() {
    setText(element.current?.text ?? "");
    setWriting(true);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const done = await act(
      () => recordPlanElement(processId, element.key, text),
      "Não foi possível gravar o elemento. O que você escreveu continua aqui; tente de novo.",
    );
    if (done) setWriting(false);
  }

  return (
    <li className="flex flex-col gap-3 py-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-xl leading-tight font-bold" title={element.description}>
          {element.name}
        </h4>
        {editable && !writing && (
          <Button variant="outline" size="sm" onClick={startWriting}>
            {element.current ? "Reescrever" : "Escrever"}
          </Button>
        )}
      </div>
      {element.current ? (
        <p className="max-w-[72ch] text-base whitespace-pre-wrap">{element.current.text}</p>
      ) : (
        !writing && <p className="text-muted-foreground max-w-[72ch]">Ainda não escrito. {element.description}</p>
      )}
      {writing && (
        <form onSubmit={submit} className="flex flex-col gap-2">
          <Label htmlFor={`plan-${element.key}`}>{element.description}</Label>
          <Textarea id={`plan-${element.key}`} rows={3} value={text} disabled={saving} onChange={(event) => setText(event.target.value)} />
          {error && <p className="text-destructive text-xs">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" disabled={saving} onClick={() => setWriting(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving || text.trim() === ""}>
              {saving ? "Gravando e avaliando…" : "Gravar"}
            </Button>
          </div>
        </form>
      )}
      {element.current && !writing && <Compatibility processId={processId} element={element} editable={editable} onChange={onChange} />}
      {element.history.length > 0 && (
        <details className="text-muted-foreground text-xs">
          <summary className="cursor-pointer">Versões anteriores ({element.history.length})</summary>
          <ul className="mt-2 flex flex-col gap-1">
            {element.history.map((item) => (
              <li key={item.id} className="whitespace-pre-wrap">
                {formatDate(item.recordedAt)}: {item.text}
              </li>
            ))}
          </ul>
        </details>
      )}
    </li>
  );
}

// A compatibilidade do elemento com a Escolha em vigor: o julgamento do avaliador como veio, e a sua decisão
// quando ele não confirma, não tem certeza ou falhou.
function Compatibility({
  processId,
  element,
  editable,
  onChange,
}: {
  processId: string;
  element: ExecutionPlanElement;
  editable: boolean;
  onChange: () => void;
}) {
  const [justification, setJustification] = useState("");
  const { saving, error, act } = useAction(onChange);
  const { status, assessment, decision } = element.compatibility;

  const assess = () => act(() => assessExecutionPlan(processId), "Não foi possível pedir a Avaliação.");
  const keep = (planAssessmentId: string, withJustification: boolean) =>
    act(
      () => keepPlanElement(processId, element.key, { planAssessmentId, justification: withJustification ? justification : null }),
      "Não foi possível registrar a decisão. A justificativa continua aqui; tente de novo.",
    );

  return (
    <div className="flex flex-col gap-3">
      {status === "compatible" && <Badge variant="success">Compatível com a Escolha</Badge>}
      {status === "kept" && (
        <p className="flex flex-col gap-1">
          <span>
            <Badge>Mantido por você</Badge>
            {assessment?.status === "failed" && <span className="text-muted-foreground"> · sem Avaliação do {assessorName(assessment.assessor)}</span>}
          </span>
          {decision?.justification && <span className="text-muted-foreground whitespace-pre-wrap">Justificativa: {decision.justification}</span>}
        </p>
      )}
      {assessment?.status === "completed" && <Verdict assessment={assessment} />}
      {status === "not_assessed" && <p className="text-muted-foreground">Ainda sem Avaliação.</p>}
      {status === "outdated" && <p className="text-muted-foreground">A Escolha mudou depois da Avaliação deste elemento: peça uma nova.</p>}
      {status === "assessment_failed" && assessment && (
        <div className="flex flex-col gap-1">
          <p className="font-semibold">{assessmentProblem(assessment)}</p>
          {assessment.message && <p className="text-muted-foreground text-xs whitespace-pre-wrap">{assessment.message}</p>}
          <p className="text-muted-foreground">Você pode tentar de novo ou manter o elemento sem Avaliação; isso fica registrado.</p>
        </div>
      )}
      {editable && (status === "not_assessed" || status === "outdated" || status === "assessment_failed") && (
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" disabled={saving} onClick={assess}>
            {saving ? "Avaliando…" : status === "assessment_failed" ? "Tentar de novo" : "Pedir Avaliação"}
          </Button>
          {status === "assessment_failed" && assessment && (
            <Button size="sm" disabled={saving} onClick={() => keep(assessment.id, false)}>
              Manter sem Avaliação
            </Button>
          )}
        </div>
      )}
      {editable && status === "awaiting_decision" && assessment && (
        <form
          className="border-amber/50 bg-amber-soft/60 flex flex-col gap-3 rounded-lg border p-4 sm:p-5"
          onSubmit={(event) => {
            event.preventDefault();
            void keep(assessment.id, true);
          }}
        >
          <Label htmlFor={`plan-justification-${element.key}`}>
            O {assessorName(assessment.assessor)} não confirma que este elemento é compatível com a Escolha. Reescreva-o ou mantenha-o, dizendo por quê (obrigatório).
          </Label>
          <Textarea
            id={`plan-justification-${element.key}`}
            rows={2}
            value={justification}
            disabled={saving}
            onChange={(event) => setJustification(event.target.value)}
          />
          <div className="flex justify-end">
            <Button type="submit" disabled={saving || justification.trim() === ""}>
              {saving ? "Registrando…" : "Manter o elemento"}
            </Button>
          </div>
        </form>
      )}
      {error && <p className="text-destructive">{error}</p>}
    </div>
  );
}

// O julgamento como veio, sem limiar escondido: a confiança aparece, alta ou baixa.
function Verdict({ assessment }: { assessment: PlanAssessment }) {
  return (
    <div className="flex max-w-xl flex-col gap-2">
      <p>
        {assessorName(assessment.assessor)}: <span className="font-semibold">{choiceText[assessment.choice!]}</span> · confiança {percent(assessment.confidence!)}
        <span className="text-muted-foreground text-xs">
          {" "}
          · modelo {assessment.assessorModel} · {formatDate(assessment.createdAt)}
        </span>
      </p>
      <DistributionBar probabilities={assessment.probabilities!} yesIs="good" />
    </div>
  );
}
