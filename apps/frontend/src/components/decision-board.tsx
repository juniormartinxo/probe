import type { ReactNode } from "react";
import type { Report, Stage } from "@/api";
import { KeepWords } from "@/components/keep-words";
import { cn } from "@/lib/utils";
import { stageName } from "@/stages";

// A Decisão de relance: as cinco Etapas lado a lado, cada uma com o que ficou decidido nela. A Escolha
// é a única em cobalto. Tudo sai do relatório congelado.
export function DecisionBoard({ report }: { report: Report }) {
  const { comparison } = report.choice;
  return (
    <div className="lg:grid lg:grid-cols-[1fr_1fr_1fr_1.2fr_1.2fr]">
      <Column stage="P">
        <p className="text-lg leading-snug whitespace-pre-wrap">
          <KeepWords text={report.decisionSummary.problemStatement} />
        </p>
      </Column>
      <Column stage="R">
        {report.constraints.length === 0 ? (
          <p>Nenhuma Restrição em vigor.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {report.constraints.map((item, index) => (
              <li key={index} className="font-semibold">
                {item.statement}
              </li>
            ))}
          </ul>
        )}
        {report.preferences.length > 0 && (
          <div className="text-ink-muted flex flex-col gap-1">
            <p className="text-xs">Preferências</p>
            <ul className="flex flex-col gap-1">
              {report.preferences.map((item, index) => (
                <li key={index}>{item.statement}</li>
              ))}
            </ul>
          </div>
        )}
      </Column>
      <Column stage="O">
        <ul className="flex flex-col gap-4">
          {report.options
            .filter((option) => option.status === "accepted")
            .map((option, index) => (
              <li key={index} className={cn(option.viability === "inviable" && "text-ink-muted")}>
                <p className={cn("font-semibold", option.viability === "inviable" && "line-through")}>
                  <KeepWords text={option.statement} />
                </p>
                {option.violations.length > 0 && <p className="mt-0.5 text-xs">viola {option.violations.join("; ")}</p>}
              </li>
            ))}
        </ul>
      </Column>
      <Column stage="B" chosen>
        <p className="font-display text-3xl leading-[1.1] font-bold text-balance lg:text-2xl xl:text-3xl">
          <KeepWords text={report.choice.option} />
        </p>
        {comparison && (
          <dl className="flex flex-col gap-3">
            <div>
              <dt className="text-xs">Ganhos</dt>
              <dd className="font-semibold whitespace-pre-wrap">{comparison.gains}</dd>
            </div>
            <div>
              <dt className="text-xs">Perdas</dt>
              <dd className="font-semibold whitespace-pre-wrap">{comparison.losses}</dd>
            </div>
          </dl>
        )}
      </Column>
      <Column stage="E">
        <dl className="flex flex-col gap-4">
          {report.executionPlan.map((element) => (
            <div key={element.key}>
              <dt className="text-ink-muted text-xs">{element.name}</dt>
              <dd className="font-semibold whitespace-pre-wrap">{element.text}</dd>
            </div>
          ))}
        </dl>
      </Column>
    </div>
  );
}

function Column({ stage, chosen = false, children }: { stage: Stage; chosen?: boolean; children: ReactNode }) {
  return (
    <section
      className={cn(
        "flex min-w-0 flex-col gap-6 px-4 py-7 text-sm sm:px-6 max-lg:border-b lg:min-h-[27rem] lg:border-r lg:last:border-r-0",
        chosen ? "bg-primary border-primary text-white" : "border-ink-line bg-ink text-paper",
      )}
    >
      <h2 className="flex items-end gap-3 lg:flex-col lg:items-start">
        <span aria-hidden className="text-[4rem] leading-[0.8] font-extrabold">
          {stage}
        </span>
        <span className="text-xl leading-tight font-bold">{stageName(stage)}</span>
      </h2>
      {children}
    </section>
  );
}
