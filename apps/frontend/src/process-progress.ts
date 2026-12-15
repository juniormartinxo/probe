import { undecidedConflictStatuses, type ProcessDetail, type Stage } from "@/api";
import { stages } from "@/stages";

// As âncoras das partes da coluna aberta, para onde o próximo passo leva.
export const anchors = {
  statement: "enunciado",
  reassessments: "revisoes",
  conflicts: "conflitos",
  options: "opcoes",
  suggestions: "sugestoes",
  viability: "viabilidade",
  balancing: "balanceamento",
  choice: "escolha",
  plan: "plano",
  request: "perguntas",
  confirmation: "confirmacao",
  finalReview: "revisao-final",
  block: (number: number) => `bloco-${number}`,
  synthesis: (number: number) => `sintese-${number}`,
};

export const openConflicts = (process: ProcessDetail) => ({
  checks: process.conflictChecks.filter((check) => check.status !== "decided"),
  pendencies: process.pendencies.filter((pendency) => pendency.reason === "conflict" && pendency.resolvedAt === null),
});

// A solicitação de Bloco mais recente da Etapa atual. `blockRequests` traz as do Processo inteiro: as de
// uma Etapa já confirmada ficam com ela.
export const currentBlockRequest = (process: ProcessDetail) =>
  process.blockRequests.findLast((request) => request.stage === process.currentStage) ?? null;

// O próximo passo do usuário na Etapa atual, na ordem em que as coisas a seguram: primeiro o que
// bloqueia, depois o que falta responder e, por fim, a Confirmação. Só orienta; nada é decidido aqui.
// null quando não há o que fazer agora (a IA está trabalhando).
export function nextStep(process: ProcessDetail): { label: string; target: string } | null {
  const stage = process.currentStage;
  if (!process.problemStatement) {
    return process.refinement?.status === "running" ? null : { label: "Confirmar o enunciado", target: anchors.statement };
  }
  if (process.reassessments.length + process.constraintReassessments.length > 0) {
    return { label: "Rever o que mudou", target: anchors.reassessments };
  }
  const conflicts = openConflicts(process);
  if (conflicts.checks.length + conflicts.pendencies.length > 0) return { label: "Resolver o conflito", target: anchors.conflicts };
  if (process.readyForFinalReview) return { label: "Ir para a Revisão final", target: anchors.finalReview };

  if (stage === "O") {
    if (process.options.some((option) => option.status === "suggested")) {
      return { label: "Responder às sugestões", target: anchors.suggestions };
    }
    if (process.options.some((option) => option.status === "accepted" && option.viability === "undecided")) {
      return { label: "Decidir a viabilidade", target: anchors.viability };
    }
  }

  const block = process.blocks.find((item) => item.stage === stage && item.synthesis === null);
  if (block) {
    return block.questions.every((question) => question.answer || question.unknown)
      ? { label: "Confirmar a síntese", target: anchors.synthesis(block.number) }
      : { label: "Responder às Perguntas", target: anchors.block(block.number) };
  }

  // Estes Pontos não entram em openStagePoints: só a Escolha e o plano os cobrem, não um Bloco.
  const stillOpen = process.stagePoints.filter((point) => point.status === "open");
  if (stillOpen.some((point) => point.coveredByChoice)) return { label: "Registrar a Escolha", target: anchors.choice };
  if (stillOpen.some((point) => point.coveredByPlan)) return { label: "Escrever o plano", target: anchors.plan };
  // Enquanto a IA formula um Bloco, a Confirmação da Etapa espera por ele.
  if (currentBlockRequest(process)?.status === "running") return null;
  if (process.openStagePoints.length === 0) return { label: `Confirmar Etapa ${stage}`, target: anchors.confirmation };
  return { label: "Gerar Perguntas", target: anchors.request };
}

// As Etapas já confirmadas em que está a resposta, a Opção ou a Escolha que o usuário precisa rever: a
// coluna fechada avisa.
export function stagesToReview(process: ProcessDetail): Set<Stage> {
  const found = new Set<Stage>();
  for (const reassessment of process.reassessments) found.add(reassessment.question.stage);
  for (const pendency of process.pendencies) {
    if (pendency.resolvedAt !== null) continue;
    if (pendency.reason === "unknown_information" && pendency.question) found.add(pendency.question.stage);
    for (const answer of pendency.conflict?.answers ?? []) found.add(answer.question.stage);
  }
  for (const check of process.conflictChecks) {
    for (const pair of check.pairs) {
      if (!undecidedConflictStatuses.includes(pair.status)) continue;
      found.add(pair.answer.question.stage);
      found.add(pair.other.question.stage);
    }
  }
  if (process.options.some((option) => option.status === "accepted" && option.viability === "undecided")) found.add("O");
  const chosen = process.chosenOptions.at(-1);
  if (chosen && process.comparisonMatrix.find((row) => row.option.id === chosen.option.id)?.viability !== "viable") found.add("B");

  // Só as anteriores: o que pede revisão na Etapa atual já aparece na coluna aberta.
  const order = (stage: Stage) => stages.findIndex((item) => item.stage === stage);
  return new Set([...found].filter((stage) => order(stage) < order(process.currentStage)));
}
