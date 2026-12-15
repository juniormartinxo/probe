import type {
  AssessmentChoice,
  Assessor,
  AssessorId,
  AssessorOutcome,
  ConflictInput,
  ConflictPairInput,
  ConstraintImpactInput,
  CoverageInput,
  ImpactInput,
  OptionPairInput,
  OptionViolationInput,
  PlanCompatibilityInput,
  Verdict,
} from "../../src/modules/assessments/assessor.ts";

export const ASSESSOR_MODEL = "avaliador-de-teste";

// Julgamento com a escolha e a confiança dadas; o restante da probabilidade fica com as outras duas.
export function verdict(choice: AssessmentChoice, confidence = 0.9): Verdict {
  const rest = (1 - confidence) / 2;
  const probabilities = { yes: rest, no: rest, insufficient: rest };
  probabilities[choice] = confidence;
  return { choice, probabilities, confidence };
}

type Verdicts = Record<string, Verdict>;

// Desfecho concluído com `yes` em cada Ponto recebido, salvo os dados em `overrides`.
export const coverageOutcome =
  (overrides: Verdicts = {}) =>
  (input: CoverageInput): AssessorOutcome<Verdicts> => ({
    status: "completed",
    model: ASSESSOR_MODEL,
    result: Object.fromEntries(input.stagePoints.map((point) => [point.key, overrides[point.key] ?? verdict("yes")])),
  });

type Step = AssessorOutcome<Verdicts> | ((input: CoverageInput) => AssessorOutcome<Verdicts>);

// Desfecho concluído de uma Avaliação de impacto, com o julgamento dado.
export const impactOutcome = (choice: AssessmentChoice, confidence = 0.9): AssessorOutcome<Verdict> => ({
  status: "completed",
  model: ASSESSOR_MODEL,
  result: verdict(choice, confidence),
});

// Desfecho concluído de uma Avaliação de conflito: o julgamento que `judge` der a cada par, ou `no`
// com confiança.
export const conflictOutcome =
  (judge: (pair: ConflictPairInput) => Verdict | undefined = () => undefined) =>
  (input: ConflictInput): AssessorOutcome<Verdicts> => ({
    status: "completed",
    model: ASSESSOR_MODEL,
    result: Object.fromEntries(input.pairs.map((pair) => [pair.key, judge(pair) ?? verdict("no")])),
  });

// Desfecho concluído de uma Avaliação de violação: o julgamento que `judge` der a cada par, ou `no`
// com confiança (a Opção cumpre a Restrição).
export const optionOutcome =
  (judge: (pair: OptionPairInput) => Verdict | undefined = () => undefined) =>
  (input: OptionViolationInput): AssessorOutcome<Verdicts> => ({
    status: "completed",
    model: ASSESSOR_MODEL,
    result: Object.fromEntries(input.pairs.map((pair) => [pair.key, judge(pair) ?? verdict("no")])),
  });

type OptionStep = AssessorOutcome<Verdicts> | ((input: OptionViolationInput) => AssessorOutcome<Verdicts>);

// Um desfecho, ou o que o avaliador faz enquanto "responde" (por exemplo, o usuário agindo em outra aba).
type PlanStep = AssessorOutcome<Verdict> | (() => Promise<AssessorOutcome<Verdict>>);

type ConflictStep = AssessorOutcome<Verdicts> | ((input: ConflictInput) => AssessorOutcome<Verdicts>);

// `Assessor` falso: desfechos na ordem; sem roteiro, `yes` em todos os Pontos, no impacto (de uma Versão
// nova ou de uma Revisão de Restrição) `no` com confiança (a Confirmação continua valendo) e, no
// conflito e na violação de Restrição por Opção, `no` com confiança em todos os pares e, na
// compatibilidade de um elemento do plano com a Escolha, `yes` com confiança.
export class FakeAssessor implements Assessor {
  readonly model = ASSESSOR_MODEL;
  readonly id: AssessorId;
  readonly configured: boolean;
  readonly connectionOutcomes: AssessorOutcome<Verdict>[] = [];
  readonly inputs: CoverageInput[] = [];
  readonly impactInputs: ImpactInput[] = [];
  readonly conflictInputs: ConflictInput[] = [];
  readonly constraintImpactInputs: ConstraintImpactInput[] = [];
  readonly optionInputs: OptionViolationInput[] = [];
  readonly planInputs: PlanCompatibilityInput[] = [];
  private readonly steps: Step[] = [];
  private readonly impactSteps: AssessorOutcome<Verdict>[] = [];
  private readonly conflictSteps: ConflictStep[] = [];
  private readonly constraintImpactSteps: AssessorOutcome<Verdict>[] = [];
  private readonly optionSteps: OptionStep[] = [];
  private readonly planSteps: PlanStep[] = [];

  constructor({ id = "jev", configured = true }: { id?: AssessorId; configured?: boolean } = {}) {
    this.id = id;
    this.configured = configured;
  }

  async testConnection(): Promise<AssessorOutcome<Verdict>> {
    return this.connectionOutcomes.shift() ?? impactOutcome("yes");
  }

  willAssessPlan(...steps: PlanStep[]): this {
    this.planSteps.push(...steps);
    return this;
  }

  async assessPlan(input: PlanCompatibilityInput): Promise<AssessorOutcome<Verdict>> {
    this.planInputs.push(input);
    const step = this.planSteps.shift() ?? impactOutcome("yes");
    return typeof step === "function" ? step() : step;
  }

  willAssessOptions(...steps: OptionStep[]): this {
    this.optionSteps.push(...steps);
    return this;
  }

  async assessOptions(input: OptionViolationInput): Promise<AssessorOutcome<Verdicts>> {
    this.optionInputs.push(input);
    const step = this.optionSteps.shift() ?? optionOutcome();
    return typeof step === "function" ? step(input) : step;
  }

  willRespond(...steps: Step[]): this {
    this.steps.push(...steps);
    return this;
  }

  willAssessImpact(...outcomes: AssessorOutcome<Verdict>[]): this {
    this.impactSteps.push(...outcomes);
    return this;
  }

  willAssessConstraintImpact(...outcomes: AssessorOutcome<Verdict>[]): this {
    this.constraintImpactSteps.push(...outcomes);
    return this;
  }

  willAssessConflicts(...steps: ConflictStep[]): this {
    this.conflictSteps.push(...steps);
    return this;
  }

  async assessConflicts(input: ConflictInput): Promise<AssessorOutcome<Verdicts>> {
    this.conflictInputs.push(input);
    const step = this.conflictSteps.shift() ?? conflictOutcome();
    return typeof step === "function" ? step(input) : step;
  }

  async assessImpact(input: ImpactInput): Promise<AssessorOutcome<Verdict>> {
    this.impactInputs.push(input);
    return this.impactSteps.shift() ?? impactOutcome("no");
  }

  async assessConstraintImpact(input: ConstraintImpactInput): Promise<AssessorOutcome<Verdict>> {
    this.constraintImpactInputs.push(input);
    return this.constraintImpactSteps.shift() ?? impactOutcome("no");
  }

  async assessCoverage(input: CoverageInput): Promise<AssessorOutcome<Verdicts>> {
    this.inputs.push(input);
    const step = this.steps.shift() ?? coverageOutcome();
    return typeof step === "function" ? step(input) : step;
  }
}
