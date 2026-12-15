import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  ApiError,
  chooseOption,
  newRecommendationAttempt,
  recordComparison,
  requestRecommendation,
  type ComparisonCells,
  type ComparisonMatrixRow,
  type ProcessDetail,
  type Recommendation,
} from "@/api";
import { AttemptList } from "@/components/attempt-list";
import { KeepWords } from "@/components/keep-words";
import { NewAttempt } from "@/components/new-attempt";
import { AiWorking, Callout, StepSection } from "@/components/section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { anchors } from "@/process-progress";
import { attemptProblem } from "@/refinement";
import { stages } from "@/stages";

export const dimensions: { key: keyof ComparisonCells; name: string }[] = [
  { key: "gains", name: "Ganhos" },
  { key: "losses", name: "Perdas" },
  { key: "effort", name: "Esforço" },
  { key: "scalability", name: "Escala" },
  { key: "maintenance", name: "Manutenção" },
  { key: "reversibility", name: "Reversibilidade" },
];

const emptyCells: ComparisonCells = { gains: "", losses: "", effort: "", scalability: "", maintenance: "", reversibility: "" };

const errorText: Record<string, string> = {
  stage_not_current: "A Etapa B já não é a atual.",
  option_not_choosable: "Esta Opção não pode ser escolhida: ela não é viável.",
  option_inviable: "Esta Opção é inviável: ela não entra na comparação.",
  invalid_discards: "Os descartes não batem com as Opções viáveis. Recarregue e tente de novo.",
  discard_reasons_required: "Diga por que descarta cada outra Opção viável.",
  recommendation_already_requested: "Já há uma Recomendação em andamento.",
  unknown_recommendation: "Esta Recomendação não sugeriu linha para a Opção.",
  no_viable_option: "Nenhuma Opção aceita é viável: não há o que recomendar.",
};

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

const fromStageB = (process: ProcessDetail) =>
  stages.findIndex((item) => item.stage === process.currentStage) >= stages.findIndex((item) => item.stage === "B");

// Balanceamento (Etapa B): a matriz qualitativa das Opções aceitas, a Recomendação da IA e a sua
// Escolha com os motivos dos descartes. A Escolha continua revisável enquanto o Processo estiver aberto.
export function Balancing({ process, onChange }: { process: ProcessDetail; onChange: () => void }) {
  if (!fromStageB(process) || process.comparisonMatrix.length === 0) return null;
  // Depois da Confirmação da Etapa E, a Escolha ainda muda na Revisão final, até a Finalização.
  const open = process.status === "open";
  const latest = process.recommendations.at(-1) ?? null;
  // A Recomendação mais recente que veio: as linhas que ela sugere aparecem onde você ainda não escreveu.
  const shown = process.recommendations.findLast((item) => item.recommendation !== null);
  const made = shown?.recommendation ?? null;
  // As anteriores: todas menos a que está à vista e a mais recente, cujo estado aparece acima, na Etapa B.
  const earlier = process.recommendations.filter((item) => item.id !== shown?.id && item.id !== latest?.id);
  return (
    <StepSection
      id={anchors.balancing}
      title="Balanceamento"
      description="Compare as Opções aceitas sem notas nem pesos: o que cada uma ganha e perde, o esforço, a escala, a manutenção e a reversibilidade. Uma Opção que viola uma Restrição é inviável e não pode ser escolhida, por melhor que seja no resto."
    >
      <Matrix process={process} suggested={made} editable={open} onChange={onChange} />
      {process.currentStage === "B" && open && <RecommendationStatus processId={process.id} recommendation={latest} onChange={onChange} />}
      {made && <RecommendationView recommendation={made} matrix={process.comparisonMatrix} />}
      {earlier.length > 0 && (
        <details className="text-muted-foreground text-xs">
          <summary className="cursor-pointer">Recomendações anteriores ({earlier.length})</summary>
          <ul className="mt-2 flex flex-col gap-1">
            {earlier.map((item) => (
              <li key={item.id}>
                {item.recommendation ? `“${item.recommendation.option.statement}”: ${item.recommendation.rationale}` : "Não veio."}
              </li>
            ))}
          </ul>
        </details>
      )}
      <Choice process={process} editable={open} onChange={onChange} />
    </StepSection>
  );
}

type Suggested = NonNullable<Recommendation["recommendation"]>;

function Matrix({
  process,
  suggested,
  editable,
  onChange,
}: {
  process: ProcessDetail;
  suggested: Suggested | null;
  editable: boolean;
  onChange: () => void;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  const recommendationId = process.recommendations.findLast((item) => item.recommendation !== null)?.id ?? null;
  const editingRow = process.comparisonMatrix.find((row) => row.option.id === editing);
  const columns = process.comparisonMatrix.map((row) => {
    const inviable = row.viability === "inviable";
    const suggestion = suggested?.comparisons.find((item) => item.option.id === row.option.id) ?? null;
    // Sem linha sua, a sugerida pela IA aparece identificada, até você aceitá-la ou escrever a sua.
    const shown = row.comparison ?? (inviable ? null : suggestion);
    return { row, inviable, shown, fromAi: row.comparison === null && shown !== null };
  });
  const cell = (column: (typeof columns)[number]) =>
    cn("border-l p-4 align-top", column.fromAi && "bg-cobalt-soft", column.inviable && "text-muted-foreground");
  const rowHead = "bg-card sticky left-0 z-1 p-4 text-left align-top font-semibold";
  return (
    <div className="flex flex-col gap-4">
      {/* Cada Opção é uma coluna: os textos são longos, e a comparação se lê dimensão a dimensão. */}
      <ScrollRegion label="Matriz de comparação das Opções">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr>
              <td className={rowHead} />
              {columns.map((column) => (
                <th key={column.row.option.id} scope="col" className={cn(cell(column), "min-w-44 font-normal")}>
                  <MatrixHead column={column} editable={editable} onEdit={() => setEditing(column.row.option.id)} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="[&>tr]:border-t">
            <tr>
              <th scope="row" className={rowHead}>
                Restrições
              </th>
              {columns.map((column) => (
                <td key={column.row.option.id} className={cell(column)}>
                  {column.row.viability === "viable" && "Atende"}
                  {column.row.viability === "undecided" && "Sem decisão"}
                  {column.inviable && (
                    <span className="text-destructive">
                      Inviável: viola {column.row.violations.map((violation) => `“${violation.statement}”`).join(", ")}
                    </span>
                  )}
                </td>
              ))}
            </tr>
            {dimensions.map((dimension) => (
              <tr key={dimension.key}>
                <th scope="row" className={rowHead}>
                  {dimension.name}
                </th>
                {columns.map((column) => (
                  <td key={column.row.option.id} className={cn(cell(column), "whitespace-pre-wrap")}>
                    {column.shown ? column.shown[dimension.key] : <span className="text-muted-foreground">—</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </ScrollRegion>
      {editingRow && (
        <ComparisonForm
          key={editingRow.option.id}
          processId={process.id}
          row={editingRow}
          suggestion={suggested?.comparisons.find((item) => item.option.id === editingRow.option.id) ?? null}
          recommendationId={recommendationId}
          onDone={() => setEditing(null)}
          onChange={onChange}
        />
      )}
    </div>
  );
}

// Rola para o lado quando a matriz não cabe, com a borda esmaecida enquanto há coluna escondida.
function ScrollRegion({ label, children }: { label: string; children: ReactNode }) {
  const region = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  const measure = () => {
    const element = region.current;
    if (element) setMore(element.scrollWidth - element.clientWidth - element.scrollLeft > 4);
  };
  useEffect(() => {
    const observer = new ResizeObserver(measure);
    observer.observe(region.current!);
    observer.observe(region.current!.firstElementChild!);
    return () => observer.disconnect();
  }, []);
  return (
    <div className="relative">
      <div
        ref={region}
        onScroll={measure}
        tabIndex={0}
        role="region"
        aria-label={label}
        className="focus-visible:ring-ring/50 overflow-x-auto rounded-lg border outline-none focus-visible:ring-[3px]"
      >
        {children}
      </div>
      <div
        aria-hidden
        className={cn(
          "from-foreground/20 pointer-events-none absolute inset-y-px right-px z-2 w-8 rounded-r-lg bg-linear-to-l to-transparent transition-opacity duration-150",
          more ? "opacity-100" : "opacity-0",
        )}
      />
    </div>
  );
}

function MatrixHead({
  column: { row, inviable, fromAi },
  editable,
  onEdit,
}: {
  column: { row: ComparisonMatrixRow; inviable: boolean; fromAi: boolean };
  editable: boolean;
  onEdit: () => void;
}) {
  return (
    <div className="flex flex-col items-start gap-2">
      <span className={cn("font-display text-lg leading-tight font-bold", inviable && "line-through")}>
        <KeepWords text={row.option.statement} />
      </span>
      {fromAi && <Badge variant="ai">Sugestão da IA</Badge>}
      {row.history.length > 0 && <span className="text-muted-foreground text-xs">{row.history.length} versão(ões) anterior(es)</span>}
      {editable && !inviable && (
        <Button variant="outline" size="sm" onClick={onEdit}>
          {row.comparison ? "Reescrever" : fromAi ? "Revisar" : "Escrever"}
        </Button>
      )}
    </div>
  );
}

// A linha de uma Opção: parte da sua, se houver, ou da sugerida pela IA; grava como veio ou editada.
function ComparisonForm({
  processId,
  row,
  suggestion,
  recommendationId,
  onDone,
  onChange,
}: {
  processId: string;
  row: ComparisonMatrixRow;
  suggestion: ComparisonCells | null;
  recommendationId: string | null;
  onDone: () => void;
  onChange: () => void;
}) {
  const start = row.comparison ?? suggestion ?? emptyCells;
  const [cells, setCells] = useState<ComparisonCells>(pick(start));
  const { saving, error, act } = useAction(onChange);
  // Só quando parte da sugestão (não de uma linha sua) a linha fica ligada à Recomendação.
  const [fromSuggestion, setFromSuggestion] = useState(row.comparison === null && suggestion !== null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const done = await act(
      () => recordComparison(processId, row.option.id, { ...cells, recommendationId: fromSuggestion ? recommendationId : null }),
      "Não foi possível gravar a linha. O que você escreveu continua aqui; tente de novo.",
    );
    if (done) onDone();
  }

  return (
    <form onSubmit={submit} className="bg-background flex flex-col gap-4 rounded-lg p-4 sm:p-5">
      <h4 className="text-lg leading-tight font-bold">
        Linha de “{row.option.statement}”
        {fromSuggestion && <span className="text-muted-foreground font-sans text-sm font-normal"> · a partir da sugestão da IA</span>}
      </h4>
      {row.comparison && suggestion && !fromSuggestion && row.comparison.recommendationId !== recommendationId && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-muted-foreground text-xs">A Recomendação mais recente sugere outra linha para esta Opção.</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={saving}
            onClick={() => {
              setCells(pick(suggestion));
              setFromSuggestion(true);
            }}
          >
            Usar a sugestão da IA
          </Button>
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {dimensions.map((dimension) => (
          <div key={dimension.key} className="flex flex-col gap-1.5">
            <Label htmlFor={`comparison-${row.option.id}-${dimension.key}`}>
              {dimension.name}
            </Label>
            <Textarea
              id={`comparison-${row.option.id}-${dimension.key}`}
              rows={2}
              value={cells[dimension.key]}
              disabled={saving}
              onChange={(event) => setCells({ ...cells, [dimension.key]: event.target.value })}
            />
          </div>
        ))}
      </div>
      {error && <p className="text-destructive text-xs">{error}</p>}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" disabled={saving} onClick={onDone}>
          Cancelar
        </Button>
        <Button type="submit" disabled={saving || dimensions.some((dimension) => cells[dimension.key].trim() === "")}>
          {saving ? "Gravando…" : "Gravar linha"}
        </Button>
      </div>
    </form>
  );
}

const pick = (source: ComparisonCells): ComparisonCells => ({
  gains: source.gains,
  losses: source.losses,
  effort: source.effort,
  scalability: source.scalability,
  maintenance: source.maintenance,
  reversibility: source.reversibility,
});

function RecommendationStatus({
  processId,
  recommendation,
  onChange,
}: {
  processId: string;
  recommendation: Recommendation | null;
  onChange: () => void;
}) {
  const { saving, error, act } = useAction(onChange);
  if (recommendation?.status === "running") {
    return <AiWorking>A IA está comparando as Opções…</AiWorking>;
  }
  const last = recommendation?.attempts.at(-1);
  return (
    <div className="flex flex-col gap-2">
      {recommendation && recommendation.status !== "completed" && last ? (
        <Callout tone="waiting">
          <p className="font-semibold">{attemptProblem(last)}</p>
          {last.message && <p className="text-muted-foreground text-xs whitespace-pre-wrap">{last.message}</p>}
          <NewAttempt last={last} open={(cli) => newRecommendationAttempt(processId, recommendation.id, cli)} onChange={onChange} />
        </Callout>
      ) : (
        <Callout tone="ai" className="flex-row flex-wrap items-center justify-between gap-4">
          <p className="max-w-[56ch]">
            A IA sugere a matriz das Opções viáveis, partindo das linhas que você já escreveu, e recomenda uma. A Escolha continua sua.
          </p>
          <Button
            variant={recommendation ? "outline" : "default"}
            disabled={saving}
            onClick={() => act(() => requestRecommendation(processId), "Não foi possível pedir a Recomendação à IA.")}
          >
            {saving ? "Pedindo…" : recommendation ? "Pedir nova Recomendação" : "Pedir Recomendação à IA"}
          </Button>
        </Callout>
      )}
      {recommendation && <AttemptList attempts={recommendation.attempts} />}
      {error && <p className="text-destructive">{error}</p>}
    </div>
  );
}

function RecommendationView({ recommendation, matrix }: { recommendation: Suggested; matrix: ComparisonMatrixRow[] }) {
  const now = matrix.find((row) => row.option.id === recommendation.option.id)?.viability;
  return (
    <Callout tone="ai" className="gap-2">
      <Badge variant="ai">Recomendação da IA</Badge>
      <p className="font-display text-xl leading-tight font-bold">{recommendation.option.statement}</p>
      <p className="max-w-[72ch] whitespace-pre-wrap">{recommendation.rationale}</p>
      {now !== "viable" && (
        <p className="text-destructive">Esta Opção deixou de ser viável depois da Recomendação. Peça uma nova, se quiser.</p>
      )}
      <p className="text-muted-foreground">É uma sugestão: ela só vira Escolha se você a registrar abaixo.</p>
    </Callout>
  );
}

// A Escolha: uma Opção viável e o motivo de descarte de cada outra viável. As inviáveis já estão
// descartadas pela Restrição que violam. Trocar de Escolha registra uma nova; a anterior fica no histórico.
function Choice({ process, editable, onChange }: { process: ProcessDetail; editable: boolean; onChange: () => void }) {
  const viable = process.comparisonMatrix.filter((row) => row.viability === "viable");
  const current = process.chosenOptions.at(-1) ?? null;
  const chosenViability = current && process.comparisonMatrix.find((row) => row.option.id === current.option.id)?.viability;
  // O formulário parte da Escolha em vigor só enquanto ela é viável: uma Opção que uma Revisão de
  // Restrição tornou inviável não pode ser escolhida de novo.
  const startingOptionId = chosenViability === "viable" ? current!.option.id : null;
  const [choosing, setChoosing] = useState(current === null);
  const [optionId, setOptionId] = useState<string | null>(startingOptionId);
  const [reasons, setReasons] = useState<Record<string, string>>(
    Object.fromEntries(current?.discards.map((discard) => [discard.option.id, discard.reason]) ?? []),
  );
  const { saving, error, act } = useAction(onChange);
  const others = viable.filter((row) => row.option.id !== optionId);

  function startChoosing() {
    // A viabilidade pode ter mudado desde que a tela abriu (uma Revisão de Restrição).
    setOptionId(startingOptionId);
    setChoosing(true);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!optionId) return;
    const done = await act(
      () => chooseOption(process.id, { optionId, discards: others.map((row) => ({ optionId: row.option.id, reason: reasons[row.option.id] ?? "" })) }),
      "Não foi possível registrar a Escolha. O que você escreveu continua aqui; tente de novo.",
    );
    if (done) setChoosing(false);
  }

  return (
    <div id={anchors.choice} tabIndex={-1} className="flex scroll-mt-44 flex-col gap-4 border-t pt-6 outline-none">
      <h4 className="text-xl leading-tight font-bold">Escolha</h4>
      {current && (
        <div className="flex flex-col gap-3">
          <div className="bg-ink text-paper flex flex-col gap-1 rounded-lg p-5">
            <p className="font-display text-2xl leading-tight font-bold">{current.option.statement}</p>
            <p className="text-ink-muted text-xs">escolhida em {formatDate(current.chosenAt)}</p>
          </div>
          {chosenViability !== "viable" && (
            <p className="text-destructive font-semibold">
              Esta Opção não é mais viável (uma Restrição foi revista). Registre uma nova Escolha.
            </p>
          )}
          {current.discards.length > 0 && (
            <ul className="text-muted-foreground flex max-w-[72ch] flex-col gap-1">
              {current.discards.map((discard) => (
                <li key={discard.option.id}>
                  Descartada “{discard.option.statement}”: {discard.reason}
                </li>
              ))}
            </ul>
          )}
          {viable.some((row) => row.option.id !== current.option.id && !current.discards.some((discard) => discard.option.id === row.option.id)) && (
            <p className="text-destructive">Há uma Opção viável sem motivo de descarte. Registre a Escolha de novo.</p>
          )}
        </div>
      )}
      {editable && !choosing && (
        <div>
          <Button variant="outline" onClick={startChoosing}>
            Trocar a Escolha
          </Button>
        </div>
      )}
      {editable && choosing && (
        <form onSubmit={submit} className="flex flex-col gap-5">
          {viable.length === 0 && <p className="text-muted-foreground">Nenhuma Opção aceita é viável agora.</p>}
          {viable.length > 0 && (
            <div className="flex flex-col gap-2">
              <p id={`choice-${process.id}`} className="font-semibold">
                Qual Opção você escolhe?
              </p>
              <RadioGroup
                aria-labelledby={`choice-${process.id}`}
                value={optionId ?? ""}
                onValueChange={setOptionId}
                disabled={saving}
                className="gap-2"
              >
                {viable.map((row) => (
                  <Label
                    key={row.option.id}
                    htmlFor={`choice-${row.option.id}`}
                    className="hover:border-foreground has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-cobalt-soft items-start gap-3 rounded-md border bg-white px-4 py-3 text-base transition-colors"
                  >
                    <RadioGroupItem value={row.option.id} id={`choice-${row.option.id}`} />
                    {row.option.statement}
                  </Label>
                ))}
              </RadioGroup>
            </div>
          )}
          {process.comparisonMatrix.some((row) => row.viability !== "viable") && (
            <p className="text-muted-foreground">
              Opções inviáveis ou sem decisão de viabilidade não podem ser escolhidas.
            </p>
          )}
          {optionId &&
            others.map((row) => (
              <div key={row.option.id} className="flex flex-col gap-1.5">
                <Label htmlFor={`discard-${row.option.id}`}>
                  Por que descartar “{row.option.statement}”?
                </Label>
                <Textarea
                  id={`discard-${row.option.id}`}
                  rows={2}
                  value={reasons[row.option.id] ?? ""}
                  disabled={saving}
                  onChange={(event) => setReasons({ ...reasons, [row.option.id]: event.target.value })}
                />
              </div>
            ))}
          {error && <p className="text-destructive text-xs">{error}</p>}
          <div className="flex justify-end gap-2">
            {current && (
              <Button type="button" variant="ghost" disabled={saving} onClick={() => setChoosing(false)}>
                Cancelar
              </Button>
            )}
            <Button
              type="submit"
              disabled={saving || !optionId || others.some((row) => (reasons[row.option.id] ?? "").trim() === "")}
            >
              {saving ? "Registrando…" : current ? "Registrar nova Escolha" : "Registrar Escolha"}
            </Button>
          </div>
        </form>
      )}
      {process.chosenOptions.length > 1 && (
        <details className="text-muted-foreground text-xs">
          <summary className="cursor-pointer">Escolhas anteriores ({process.chosenOptions.length - 1})</summary>
          <ul className="mt-2 flex flex-col gap-1">
            {process.chosenOptions.slice(0, -1).map((item) => (
              <li key={item.id}>
                “{item.option.statement}”, de {formatDate(item.chosenAt)} a {formatDate(item.supersededAt!)}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
