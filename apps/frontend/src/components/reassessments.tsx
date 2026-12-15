import { useState, type ReactNode } from "react";
import {
  ApiError,
  decideConstraintImpact,
  decideImpact,
  reconfirmPendency,
  retryConstraintImpact,
  retryImpactAssessment,
  synthesisInForce,
  type AssessmentChoice,
  type AssessorFailureReason,
  type AssessorId,
  type ConstraintReassessment,
  type DependentConfirmation,
  type ImpactAssessment,
  type ProcessDetail,
  type Reassessment,
  type ReassessmentStatus,
  type Stage,
} from "@/api";
import { assessmentProblem, assessorName } from "@/assessor";
import { DistributionBar } from "@/components/distribution-bar";
import { StepSection } from "@/components/section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { anchors } from "@/process-progress";
import { stageName } from "@/stages";

const impactText: Record<AssessmentChoice, string> = {
  yes: "afeta a Confirmação",
  no: "não afeta a Confirmação",
  insufficient: "informação insuficiente",
};

const errorText: Record<string, string> = {
  reassessment_not_found: "Esta revisão já não está aberta; a resposta pode ter mudado de novo.",
  reassessment_decided: "Esta revisão já tem uma Pendência aberta.",
  unknown_assessment: "Há uma Avaliação mais recente do que a que você viu. Confira-a antes de decidir.",
  impact_assessed: "O avaliador já julgou o impacto.",
  pendency_resolved: "Esta Pendência já foi resolvida.",
};

const percent = (value: number) => `${Math.round(value * 100)}%`;

export function confirmationName(confirmation: DependentConfirmation): string {
  return confirmation.kind === "block_synthesis"
    ? `Síntese do Bloco ${confirmation.blockNumber} (Etapa ${confirmation.stage})`
    : `Confirmação da Etapa ${confirmation.stage} · ${stageName(confirmation.stage)}`;
}

// O que precisa ser revisto e por quê: cada Confirmação que dependia de uma resposta que mudou, ou de
// uma Restrição que foi revista, com a mudança e a Avaliação de impacto. O que não foi afetado
// continua valendo, e o usuário segue respondendo as outras Perguntas.
export function Reassessments({ process, onChange }: { process: ProcessDetail; onChange: () => void }) {
  if (process.reassessments.length === 0 && process.constraintReassessments.length === 0) return null;
  return (
    <StepSection
      id={anchors.reassessments}
      attention
      title="O que precisa ser revisto"
      description="Uma resposta mudou, ou uma Restrição foi revista, depois de sustentar uma Confirmação. O avaliador julga se a mudança a afeta; quem decide é você. O resto continua valendo, e você pode seguir respondendo as outras Perguntas."
    >
      <ul className="flex flex-col gap-6">
        {process.reassessments.map((reassessment) => (
          <ReassessmentItem
            key={`${reassessment.newVersion.id}-${reassessment.confirmation.kind === "stage" ? reassessment.confirmation.stage : reassessment.confirmation.blockId}`}
            process={process}
            reassessment={reassessment}
            onChange={onChange}
          />
        ))}
        {process.constraintReassessments.map((reassessment) => (
          <ConstraintReassessmentItem
            key={`${reassessment.revision.id}-${reassessment.confirmation.stage}`}
            process={process}
            reassessment={reassessment}
            onChange={onChange}
          />
        ))}
      </ul>
    </StepSection>
  );
}

function ReassessmentItem({
  process,
  reassessment,
  onChange,
}: {
  process: ProcessDetail;
  reassessment: Reassessment;
  onChange: () => void;
}) {
  const { confirmation, question, previousVersion, newVersion } = reassessment;
  const confirmedSynthesis =
    confirmation.kind === "block_synthesis" ? process.blocks.find((block) => block.id === confirmation.blockId)?.synthesis : undefined;
  return (
    <ImpactReview
      process={process}
      confirmation={confirmation}
      status={reassessment.status}
      impactAssessments={reassessment.impactAssessments}
      pendencyId={reassessment.pendencyId}
      synthesis={confirmedSynthesis ? synthesisInForce(confirmedSynthesis) : null}
      correctable
      retry={() => retryImpactAssessment(process.id, newVersion.id, confirmation)}
      decide={(impactAssessmentId, decision) => decideImpact(process.id, newVersion.id, { confirmation, impactAssessmentId, decision })}
      onChange={onChange}
    >
      A resposta da Pergunta {question.number} do Bloco {question.blockNumber} (“{question.wording}”) mudou de “
      {previousVersion.answer}” (Versão {previousVersion.number}) para “{newVersion.answer}” (Versão {newVersion.number}).
      Esta Confirmação dependia da resposta anterior.
    </ImpactReview>
  );
}

function ConstraintReassessmentItem({
  process,
  reassessment,
  onChange,
}: {
  process: ProcessDetail;
  reassessment: ConstraintReassessment;
  onChange: () => void;
}) {
  const { confirmation, revision } = reassessment;
  const { replacement } = revision;
  return (
    <ImpactReview
      process={process}
      confirmation={confirmation}
      status={reassessment.status}
      impactAssessments={reassessment.impactAssessments}
      pendencyId={reassessment.pendencyId}
      synthesis={null}
      correctable={false}
      retry={() => retryConstraintImpact(process.id, revision.id, confirmation.stage)}
      decide={(impactAssessmentId, decision) =>
        decideConstraintImpact(process.id, revision.id, { stage: confirmation.stage, impactAssessmentId, decision })
      }
      onChange={onChange}
    >
      A Restrição “{revision.constraint.statement}” foi revista
      {replacement
        ? ` e substituída pela ${replacement.kind === "constraint" ? "Restrição" : "Preferência"} “${replacement.item.statement}”.`
        : " e retirada, sem substituta."}
      {revision.note && ` Nota: ${revision.note}`} Esta Confirmação valia com a Restrição anterior.
    </ImpactReview>
  );
}

// Uma Confirmação em revisão: a mudança, a Avaliação de impacto e o que o usuário faz em cada
// estado (pedir a Avaliação, decidir sem o avaliador ou com ele incerto, reconfirmar).
function ImpactReview({
  process,
  confirmation,
  status,
  impactAssessments,
  pendencyId,
  synthesis,
  correctable,
  retry,
  decide,
  onChange,
  children,
}: {
  process: ProcessDetail;
  confirmation: DependentConfirmation;
  status: ReassessmentStatus;
  impactAssessments: ImpactAssessment[];
  pendencyId: string | null;
  // O texto da síntese que vale; null quando a Confirmação é a da Etapa.
  synthesis: string | null;
  // A mudança é uma resposta, que o usuário pode corrigir com uma Versão nova.
  correctable: boolean;
  retry: () => Promise<unknown>;
  decide: (impactAssessmentId: string, decision: "open_pendency" | "keep_confirmation") => Promise<unknown>;
  onChange: () => void;
  children: ReactNode;
}) {
  const latest = impactAssessments.at(-1) ?? null;
  const pendency = process.pendencies.find((item) => item.id === pendencyId) ?? null;
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();

  async function act(action: () => Promise<unknown>, failure: string) {
    setSaving(true);
    setError(undefined);
    try {
      await action();
    } catch (caught) {
      setError((caught instanceof ApiError && caught.code && errorText[caught.code]) || failure);
    } finally {
      setSaving(false);
      onChange();
    }
  }

  const choose = (decision: "open_pendency" | "keep_confirmation") =>
    act(() => decide(latest!.id, decision), "Não foi possível registrar a sua decisão; tente de novo.");
  const assess = () => act(retry, "Não foi possível pedir a Avaliação de impacto.");

  return (
    <li className="border-signal-line flex flex-col gap-3 border-t pt-5">
      <div className="flex flex-wrap items-center gap-2">
        <h4 className="text-lg leading-tight font-bold">{confirmationName(confirmation)}</h4>
        {status === "pendency_open" && <Badge variant="destructive">Pendência de reavaliação</Badge>}
      </div>
      <p className="max-w-[72ch]">{children}</p>
      {latest && <ImpactLine assessment={latest} />}
      {impactAssessments.length > 1 && (
        <details className="text-muted-foreground text-xs">
          <summary className="cursor-pointer">Avaliações anteriores ({impactAssessments.length - 1})</summary>
          <ul className="mt-2 flex flex-col gap-1">
            {impactAssessments.slice(0, -1).map((assessment) => (
              <li key={assessment.id}>
                <ImpactLine assessment={assessment} />
              </li>
            ))}
          </ul>
        </details>
      )}

      {status === "not_assessed" && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p>O avaliador ainda não julgou o impacto desta mudança.</p>
          <Button variant="outline" size="sm" disabled={saving} onClick={assess}>
            {saving ? "Avaliando…" : "Avaliar impacto"}
          </Button>
        </div>
      )}
      {(status === "assessment_failed" || status === "awaiting_decision") && (
        <div className="flex flex-col gap-3">
          <p>
            {status === "assessment_failed"
              ? "Você pode tentar de novo ou decidir sem Avaliação; a decisão fica registrada."
              : "O avaliador não tem certeza. Decida se a mudança pede revisão desta Confirmação."}
          </p>
          <div className="flex flex-wrap gap-2">
            {status === "assessment_failed" && (
              <Button variant="outline" size="sm" disabled={saving} onClick={assess}>
                Tentar de novo
              </Button>
            )}
            <Button variant="outline" size="sm" disabled={saving} onClick={() => choose("open_pendency")}>
              Abrir Pendência
            </Button>
            <Button variant="outline" size="sm" disabled={saving} onClick={() => choose("keep_confirmation")}>
              Manter a Confirmação
            </Button>
          </div>
        </div>
      )}
      {status === "pendency_open" && pendency && (
        <Reconfirmation
          processId={process.id}
          pendencyId={pendency.id}
          openedBy={pendency.reassessment?.openedBy ?? "assessor"}
          synthesis={synthesis}
          stage={confirmation.stage}
          correctable={correctable}
          saving={saving}
          onReconfirm={(text) => act(() => reconfirmPendency(process.id, pendency.id, text), "Não foi possível reconfirmar; tente de novo.")}
        />
      )}
      {error && <p className="text-destructive text-xs">{error}</p>}
    </li>
  );
}

// Um julgamento do avaliador como veio: a escolha, nos termos da Avaliação, a confiança e as probabilidades.
// `yesIs` diz se o "sim" desta Avaliação é boa ou má notícia.
export function JudgmentLine({
  assessor,
  choice,
  confidence,
  probabilities,
  texts,
  yesIs,
}: {
  assessor: AssessorId;
  choice: AssessmentChoice;
  confidence: number;
  probabilities: Record<AssessmentChoice, number>;
  texts: Record<AssessmentChoice, string>;
  yesIs: "good" | "bad";
}) {
  return (
    <div className="flex max-w-xl flex-col gap-2 text-sm">
      <p>
        {assessorName(assessor)}: <span className="font-semibold">{texts[choice]}</span> · confiança {percent(confidence)}
      </p>
      <DistributionBar probabilities={probabilities} yesIs={yesIs} />
    </div>
  );
}

// Uma Avaliação que falhou: o motivo e a mensagem.
export function FailedJudgment({
  assessment,
}: {
  assessment: { assessor: AssessorId; failureReason: AssessorFailureReason | null; message: string | null };
}) {
  const { message } = assessment;
  return (
    <div className="flex flex-col gap-1 text-sm">
      <span className="font-semibold">{assessmentProblem(assessment)}</span>
      {message && <span className="text-muted-foreground text-xs whitespace-pre-wrap">{message}</span>}
    </div>
  );
}

// A Avaliação de impacto como veio, ou a falha.
export function ImpactLine({ assessment }: { assessment: ImpactAssessment }) {
  if (assessment.status === "failed") {
    return <FailedJudgment assessment={assessment} />;
  }
  return (
    <JudgmentLine
      assessor={assessment.assessor}
      choice={assessment.choice!}
      confidence={assessment.confidence!}
      probabilities={assessment.probabilities!}
      texts={impactText}
      yesIs="bad"
    />
  );
}

// Resolver a Pendência: reconfirmar a Confirmação com a mudança (numa síntese de bloco, com o texto
// corrigido, se precisar) ou, quando a mudança é uma resposta, corrigi-la na Pergunta com uma Versão nova.
function Reconfirmation({
  processId,
  pendencyId,
  openedBy,
  synthesis,
  stage,
  correctable,
  saving,
  onReconfirm,
}: {
  processId: string;
  pendencyId: string;
  openedBy: "assessor" | "user";
  // O texto da síntese que vale; null quando a Confirmação é a da Etapa.
  synthesis: string | null;
  stage: Stage;
  correctable: boolean;
  saving: boolean;
  onReconfirm: (synthesis: string | null) => void;
}) {
  const [text, setText] = useState(synthesis ?? "");
  const id = `reconfirm-${processId}-${pendencyId}`;
  return (
    <div className="flex flex-col gap-3">
      <p className="max-w-[72ch]">
        {openedBy === "assessor" ? "O avaliador julgou que a mudança afeta esta Confirmação." : "Você abriu esta Pendência."} Ela bloqueia a
        Confirmação da Etapa {stage} e das seguintes até você resolvê-la:{" "}
        {correctable
          ? "reconfirme com a resposta nova ou corrija a resposta na Pergunta (uma Versão nova substitui esta Pendência)."
          : "reconfirme a Etapa com a Restrição revista."}
      </p>
      {synthesis !== null && (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={id}>
            Síntese do Bloco. Corrija o texto se a resposta nova pedir.
          </Label>
          <Textarea id={id} value={text} rows={3} disabled={saving} onChange={(event) => setText(event.target.value)} />
        </div>
      )}
      <div className="flex justify-end">
        <Button
          disabled={saving || (synthesis !== null && text.trim() === "")}
          onClick={() => onReconfirm(synthesis !== null && text.trim() !== synthesis.trim() ? text : null)}
        >
          {saving ? "Reconfirmando…" : synthesis !== null ? "Reconfirmar a síntese" : `Reconfirmar a Etapa ${stage}`}
        </Button>
      </div>
    </div>
  );
}
