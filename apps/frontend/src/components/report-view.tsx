import { createContext, useContext, type ReactNode } from "react";
import { Link } from "react-router";
import type { ComparisonCells, DecisionSummary, ItemStatement, OptionViability, OriginChange, Report, ReportAssumption, ReportHistoryEntry, ReportStage } from "@/api";
import { assessorName } from "@/assessor";
import { dimensions } from "@/components/balancing";
import { itemDetails } from "@/components/constraints-and-preferences";
import { KeepWords } from "@/components/keep-words";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { derivationText, stageName, stagePointStatusText } from "@/stages";

const viabilityText: Record<OptionViability, string> = { viable: "viável", inviable: "inviável", undecided: "sem decisão" };

const viabilityBadge = { viable: "success", inviable: "destructive", undecided: "warning" } as const;

const questionStatusText: Record<ReportStage["blocks"][number]["questions"][number]["status"], string> = {
  confirmed: "confirmada",
  provisional: "provisória",
  unknown: "informação desconhecida",
  unanswered: "sem resposta",
};

// Sem avaliador gravado, era o Jev: só havia ele quando o relatório foi congelado.
const assumptionText = ({ kind, assessor = "jev" }: ReportAssumption): string =>
  assumptionTexts[kind].replace("{avaliador}", assessorName(assessor));

const assumptionTexts: Record<ReportAssumption["kind"], string> = {
  inapplicable: "Ponto inaplicável",
  absence: "Ausência registrada",
  clarification: "Esclarecimento de conflito",
  confirmed_against_assessment: "Confirmada contra a Avaliação do {avaliador}",
  confirmed_without_assessment: "Confirmada sem Avaliação ({avaliador} em falha)",
  plan_element_kept: "Elemento do plano mantido contra o {avaliador}",
};

const historyKindText: Record<ReportHistoryEntry["kind"], string> = {
  answer: "Resposta",
  synthesis: "Síntese",
  constraint: "Restrição",
  preference: "Preferência",
  option: "Opção",
  comparison: "Matriz",
  choice: "Escolha",
  plan_element: "Plano",
};

const discardText: Record<Report["discardedOptions"][number]["by"], string> = {
  choice: "descartada pela Escolha",
  constraint: "viola uma Restrição",
  options_stage: "descartada na Etapa O",
};

// O nível dos títulos: o relatório é a página, no Processo finalizado, ou uma parte da Revisão final.
export const ReportHeadingLevel = createContext<2 | 4>(2);

function Section({ title, children }: { title: string; children: ReactNode }) {
  const level = useContext(ReportHeadingLevel);
  const Heading = level === 2 ? "h2" : "h4";
  return (
    <section className="flex max-w-[76ch] flex-col gap-3">
      <Heading className={cn("leading-tight font-bold", level === 2 ? "text-2xl" : "text-xl")}>{title}</Heading>
      {children}
    </section>
  );
}

function SubHeading({ children }: { children: ReactNode }) {
  const Heading = useContext(ReportHeadingLevel) === 2 ? "h3" : "h5";
  return <Heading className="font-display text-lg leading-tight font-bold">{children}</Heading>;
}

function Cells({ cells }: { cells: ComparisonCells }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
      {dimensions.map(({ key, name }) => (
        <div key={key}>
          <dt className="text-muted-foreground text-xs">{name}</dt>
          <dd className="whitespace-pre-wrap">{cells[key]}</dd>
        </div>
      ))}
    </dl>
  );
}

function Items({ items, empty }: { items: ItemStatement[]; empty: string }) {
  if (items.length === 0) return <p className="text-muted-foreground">{empty}</p>;
  return (
    <ul className="flex list-disc flex-col gap-1 pl-5">
      {items.map((item, index) => (
        <li key={index}>
          {item.statement}
          {itemDetails(item) && <span className="text-muted-foreground"> ({itemDetails(item)})</span>}
        </li>
      ))}
    </ul>
  );
}

// Uma mudança em relação à origem, como o relatório exportado a escreve: "—" no que não havia.
const describeChange = ({ subject, before, after }: OriginChange): string => `${subject}: ${before ?? "—"} → ${after ?? "—"}`;

const originTitle = (kind: "reconsideration" | "spinoff") => (kind === "spinoff" ? "Decisão da origem" : "O que mudou em relação à origem");

// Num Processo derivado, de onde ele veio e, numa Reconsideração, o que mudou em relação à origem; num
// Desdobramento, a Decisão da origem, só como contexto.
export function OriginSection({ report }: { report: Report }) {
  const { origin } = report.identification;
  if (!origin) return null;
  const from = (
    <p className="text-muted-foreground">
      {derivationText[origin.kind]} do{" "}
      <Link to={`/processes/${origin.processId}`} className="text-primary underline">
        Processo finalizado em {formatDate(origin.finalizedAt)}
      </Link>
      .
    </p>
  );
  if (origin.kind === "spinoff") {
    return (
      <Section title={originTitle(origin.kind)}>
        {from}
        <p className="text-muted-foreground">Só como contexto: não é resposta, Escolha nem plano deste Processo.</p>
        <DecisionSummaryContent summary={origin.decision} />
      </Section>
    );
  }
  return (
    <Section title={originTitle(origin.kind)}>
      {from}
      {origin.changes.length === 0 ? (
        <p className="text-muted-foreground">Nada mudou em relação à origem.</p>
      ) : (
        <ul className="flex list-disc flex-col gap-1 pl-5">
          {origin.changes.map((change, index) => (
            <li key={index} className="whitespace-pre-wrap">
              {describeChange(change)}
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

export function DecisionSummarySection({ report }: { report: Report }) {
  return (
    <Section title="Resumo da Decisão">
      <DecisionSummaryContent summary={report.decisionSummary} />
    </Section>
  );
}

// A Decisão em poucas linhas: o problema, a Escolha, os descartes e o plano.
export function DecisionSummaryContent({ summary }: { summary: DecisionSummary }) {
  return (
    <>
      <p className="whitespace-pre-wrap">{summary.problemStatement}</p>
      <p>
        <span className="text-muted-foreground">Escolha: </span>
        <span className="font-semibold">{summary.chosenOption}</span>
      </p>
      {summary.discards.length > 0 && (
        <ul className="flex list-disc flex-col gap-1 pl-5">
          {summary.discards.map((discard) => (
            <li key={discard.option}>
              {discard.option}: <span className="text-muted-foreground">{discard.reason}</span>
            </li>
          ))}
        </ul>
      )}
      <ul className="flex flex-col gap-1">
        {summary.executionPlan.map((element) => (
          <li key={element.key}>
            <span className="text-muted-foreground">{element.name}: </span>
            {element.text}
          </li>
        ))}
      </ul>
    </>
  );
}

export function ProblemSection({ report }: { report: Report }) {
  return (
    <Section title="Problema">
      <div>
        <p className="text-muted-foreground text-xs">Descrição original</p>
        <p className="whitespace-pre-wrap">{report.problem.originalDescription}</p>
      </div>
      <div>
        <p className="text-muted-foreground text-xs">Enunciado confirmado</p>
        <p className="font-semibold whitespace-pre-wrap">{report.problem.statement}</p>
      </div>
    </Section>
  );
}

export function ConstraintsAndPreferencesSection({ report }: { report: Report }) {
  return (
    <div className="grid gap-8 md:grid-cols-2">
      <Section title="Restrições">
        <Items items={report.constraints} empty="Nenhuma Restrição em vigor." />
      </Section>
      <Section title="Preferências">
        <Items items={report.preferences} empty="Nenhuma Preferência em vigor." />
      </Section>
    </div>
  );
}

// A Escolha e o que a justifica (a linha dela na matriz), com as concessões: o que ela perde e as
// Opções deixadas de lado.
export function ChoiceSection({ report }: { report: Report }) {
  return (
    <Section title="Escolha e justificativa">
      <div>
        <p className="text-base font-semibold">{report.choice.option}</p>
        {report.choice.description && (
          <p className="text-muted-foreground whitespace-pre-wrap">
            <KeepWords text={report.choice.description} />
          </p>
        )}
      </div>
      {report.choice.comparison ? (
        <Cells cells={report.choice.comparison} />
      ) : (
        <p className="text-muted-foreground">A Opção escolhida não tem linha na Matriz qualitativa.</p>
      )}
    </Section>
  );
}

export function DiscardsSection({ report }: { report: Report }) {
  return (
    <Section title="Opções descartadas">
      {report.discardedOptions.length === 0 ? (
        <p className="text-muted-foreground">Nenhuma outra Opção.</p>
      ) : (
        <ul className="flex list-disc flex-col gap-1 pl-5">
          {report.discardedOptions.map((discard, index) => (
            <li key={index}>
              {discard.option} <span className="text-muted-foreground">({discardText[discard.by]})</span>
              {discard.reason && <span className="text-muted-foreground">: {discard.reason}</span>}
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

export function PlanSection({ report }: { report: Report }) {
  return (
    <Section title="Plano de execução">
      <ul className="flex flex-col gap-4">
        {report.executionPlan.map((element) => (
          <li key={element.key}>
            <p className="text-muted-foreground text-xs">
              {element.name}
              {element.compatibility === "kept" && " · mantido contra a Avaliação"}
            </p>
            <p className="whitespace-pre-wrap">{element.text}</p>
            {element.justification && <p className="text-muted-foreground">Justificativa: {element.justification}</p>}
          </li>
        ))}
      </ul>
    </Section>
  );
}

// O registro de uma Etapa fica recolhido: é o detalhe do relatório, e cinco deles abertos o soterram.
function StageRecord({ stage }: { stage: ReportStage }) {
  return (
    <details className="py-3">
      <summary className="text-base">
        <span className="font-semibold">
          Etapa {stage.stage} · {stageName(stage.stage)}
        </span>
        {stage.confirmation && (
          <span className="text-muted-foreground text-xs"> · confirmada em {formatDate(stage.confirmation.confirmedAt)}</span>
        )}
      </summary>
      <div className="flex flex-col gap-5 py-4 pl-5">
        <ul className="flex flex-col gap-1">
          {stage.stagePoints.map((point) => (
            <li key={point.key}>
              {point.name}: {stagePointStatusText[point.status]}
              {point.justification && <span className="text-muted-foreground"> ({point.justification})</span>}
            </li>
          ))}
        </ul>
        {stage.blocks.map((block) => (
          <div key={block.number} className="flex flex-col gap-3">
            <SubHeading>
              Bloco {block.number}
              {block.inherited && " · Respostas herdadas"}
            </SubHeading>
            <ol className="flex flex-col gap-4">
              {block.questions.map((question) => (
                <li key={question.number} className="flex flex-col gap-1">
                  <p className="text-muted-foreground">
                    {block.number}.{question.number} {question.wording}
                    {question.reformulates && <span className="text-xs"> (reformula a {question.reformulates})</span>}
                  </p>
                  <p>
                    <span className="font-semibold">{question.answer ?? "—"}</span>{" "}
                    <Badge variant={question.status === "confirmed" ? "success" : "outline"}>{questionStatusText[question.status]}</Badge>
                  </p>
                  {question.choices.length > 0 && (
                    <p className="text-muted-foreground text-xs">Alternativas apresentadas: {question.choices.join("; ")}</p>
                  )}
                </li>
              ))}
            </ol>
            {block.synthesis && <p className="whitespace-pre-wrap">Síntese: {block.synthesis}</p>}
          </div>
        ))}
      </div>
    </details>
  );
}

function StagesSection({ report }: { report: Report }) {
  return (
    <Section title="Registro por Etapa">
      <div className="divide-y border-y">
        {report.stages.map((stage) => (
          <StageRecord key={stage.stage} stage={stage} />
        ))}
      </div>
    </Section>
  );
}

function OptionsSection({ report }: { report: Report }) {
  return (
    <Section title="Opções">
      <ul className="flex list-disc flex-col gap-1 pl-5">
        {report.options.map((option, index) => (
          <li key={index}>
            {option.statement}
            <span className="text-muted-foreground">
              {" "}
              ({option.origin === "ai" ? "sugerida pela IA" : "sua"} ·{" "}
              {option.status === "discarded" ? "descartada" : option.viability ? viabilityText[option.viability] : "aceita"})
            </span>
            {option.violations.length > 0 && <span className="text-muted-foreground">: viola {option.violations.join("; ")}</span>}
          </li>
        ))}
      </ul>
    </Section>
  );
}

function AssumptionsSection({ report }: { report: Report }) {
  return (
    <Section title="Suposições e esclarecimentos">
      {report.assumptionsAndClarifications.length === 0 ? (
        <p className="text-muted-foreground">Nenhuma.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {report.assumptionsAndClarifications.map((assumption, index) => (
            <li key={index}>
              <span className="text-muted-foreground">
                {assumptionText(assumption)} · Etapa {assumption.stage}:{" "}
              </span>
              {assumption.subject}
              {assumption.text && <span className="text-muted-foreground">: {assumption.text}</span>}
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

function ComparisonSection({ report }: { report: Report }) {
  return (
    <Section title="Comparação das Opções">
      <ul className="divide-y border-y">
        {report.comparison.map((row, index) => (
          <li key={index} className="flex flex-col gap-3 py-5">
            <div className="flex flex-wrap items-center gap-2">
              <SubHeading>
                <KeepWords text={row.option} />
              </SubHeading>
              <Badge variant={viabilityBadge[row.viability]}>{viabilityText[row.viability]}</Badge>
            </div>
            {row.violations.length > 0 && <p className="text-destructive">Viola: {row.violations.join("; ")}</p>}
            {row.cells ? <Cells cells={row.cells} /> : <p className="text-muted-foreground">Sem linha na matriz.</p>}
          </li>
        ))}
      </ul>
      {report.recommendations.length > 0 && (
        <div className="border-primary bg-cobalt-soft flex flex-col gap-2 rounded-lg border border-dashed p-5">
          <p className="text-cobalt-deep font-semibold">Recomendações da IA (sugestões, nenhuma virou Escolha sozinha)</p>
          <ul className="flex list-disc flex-col gap-1 pl-5">
            {report.recommendations.map((recommendation, index) => (
              <li key={index}>
                “{recommendation.option}”: {recommendation.rationale}
              </li>
            ))}
          </ul>
        </div>
      )}
    </Section>
  );
}

function HistorySection({ report }: { report: Report }) {
  return (
    <Section title="Histórico">
      <details className="border-y py-3">
        <summary className="font-semibold">
          {report.history.length === 1 ? "1 registro" : `${report.history.length} registros`}
        </summary>
        <ul className="mt-3 divide-y border-t text-xs">
          {report.history.map((entry, index) => (
            <li key={index} className={cn("py-2.5", entry.status === "superseded" && "text-muted-foreground")}>
              <Badge variant={entry.status === "valid" ? "success" : "outline"}>{entry.status === "valid" ? "válido" : "superado"}</Badge>{" "}
              {formatDate(entry.recordedAt)} · {historyKindText[entry.kind]} · {entry.subject}: {entry.text}
            </li>
          ))}
        </ul>
      </details>
    </Section>
  );
}

// O relatório inteiro, do geral ao detalhe: o resumo da Decisão, o registro por Etapa, as suposições e
// esclarecimentos, a comparação das Opções, a Escolha, os descartes, o plano e, por último, o histórico.
// `index`: com o índice das partes ao lado, na página do Processo finalizado, em que as cinco colunas já
// são o resumo da Decisão.
export function ReportView({ report, index = false }: { report: Report; index?: boolean }) {
  const { origin } = report.identification;
  const parts = [
    ...(origin ? [{ id: "origem", title: originTitle(origin.kind), content: <OriginSection report={report} /> }] : []),
    ...(index ? [] : [{ id: "resumo", title: "Resumo da Decisão", content: <DecisionSummarySection report={report} /> }]),
    { id: "problema", title: "Problema", content: <ProblemSection report={report} /> },
    { id: "restricoes", title: "Restrições e Preferências", content: <ConstraintsAndPreferencesSection report={report} /> },
    { id: "etapas", title: "Registro por Etapa", content: <StagesSection report={report} /> },
    { id: "opcoes", title: "Opções", content: <OptionsSection report={report} /> },
    { id: "suposicoes", title: "Suposições e esclarecimentos", content: <AssumptionsSection report={report} /> },
    { id: "comparacao", title: "Comparação das Opções", content: <ComparisonSection report={report} /> },
    { id: "escolha", title: "Escolha e justificativa", content: <ChoiceSection report={report} /> },
    { id: "descartes", title: "Opções descartadas", content: <DiscardsSection report={report} /> },
    { id: "plano", title: "Plano de execução", content: <PlanSection report={report} /> },
    { id: "historico", title: "Histórico", content: <HistorySection report={report} /> },
  ];
  const body = (
    <div className="flex min-w-0 flex-col gap-11 text-sm">
      {parts.map((part) => (
        <div key={part.id} id={index ? `relatorio-${part.id}` : undefined} className="scroll-mt-24">
          {part.content}
        </div>
      ))}
    </div>
  );
  if (!index) return body;
  return (
    <div className="grid gap-10 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-16">
      <nav aria-label="Partes do relatório" className="hidden lg:block">
        <ol className="sticky top-24 flex flex-col text-sm">
          {parts.map((part) => (
            <li key={part.id}>
              <a
                href={`#relatorio-${part.id}`}
                className="text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 block rounded-sm py-1.5 outline-none hover:underline focus-visible:ring-[3px]"
              >
                {part.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>
      {body}
    </div>
  );
}
