import { useState, type FormEvent } from "react";
import {
  ApiError,
  confirmProblemStatement,
  requestRefinement,
  newRefinementAttempt,
  type ProblemStatement,
  type ProcessDetail,
  type Proposal,
  type Refinement,
} from "@/api";
import { AttemptList } from "@/components/attempt-list";
import { NewAttempt } from "@/components/new-attempt";
import { AiWorking, Callout, StepSection } from "@/components/section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatDate } from "@/lib/format";
import { anchors } from "@/process-progress";
import { attemptProblem, originName } from "@/refinement";

// Enunciado do problema: a proposta da IA aparece como sugestão até o usuário confirmar o texto,
// como veio ou corrigido. `onChange` recarrega o Processo depois de cada ação.
export function ProblemStatementSection({ process, onChange }: { process: ProcessDetail; onChange: () => void }) {
  const { problemStatement, refinement } = process;
  return (
    <StepSection id={anchors.statement} title="Enunciado do problema">
      {problemStatement ? (
        <ConfirmedStatement statement={problemStatement} lateProposal={refinement?.proposal?.arrivedAfterConfirmation} />
      ) : (
        <>
          <RefinementStatus processId={process.id} refinement={refinement} onChange={onChange} />
          <StatementForm
            processId={process.id}
            proposal={refinement?.proposal ?? null}
            onChange={onChange}
          />
        </>
      )}
      {refinement && <AttemptList attempts={refinement.attempts} />}
    </StepSection>
  );
}

function ConfirmedStatement({ statement, lateProposal }: { statement: ProblemStatement; lateProposal?: boolean }) {
  return (
    <div className="flex flex-col gap-3">
      <p className="font-display max-w-[40ch] text-2xl leading-snug font-semibold whitespace-pre-wrap">{statement.statement}</p>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Badge>Confirmado</Badge>
        <span className="text-muted-foreground text-xs">
          {originName(statement.origin)} · {formatDate(statement.confirmedAt)}
        </span>
      </div>
      {lateProposal && (
        <p className="text-muted-foreground">
          Uma proposta da IA chegou depois da Confirmação e não alterou o enunciado.
        </p>
      )}
    </div>
  );
}

function RefinementStatus({
  processId,
  refinement,
  onChange,
}: {
  processId: string;
  refinement: Refinement | null;
  onChange: () => void;
}) {
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string>();

  async function send(action: (processId: string) => Promise<Refinement>) {
    setSending(true);
    setError(undefined);
    try {
      await action(processId);
    } catch (caught) {
      // Outra aba pode ter pedido antes; o estado recarregado mostra o que vale.
      if (!(caught instanceof ApiError && caught.status === 409)) setError("Não foi possível pedir a proposta à IA.");
    } finally {
      setSending(false);
      onChange();
    }
  }

  if (!refinement) {
    return (
      <Callout tone="ai" className="flex-row flex-wrap items-center justify-between gap-4">
        <p>Peça à IA uma proposta de enunciado, ou escreva o seu abaixo.</p>
        <Button variant="outline" disabled={sending} onClick={() => send(requestRefinement)}>
          {sending ? "Pedindo…" : "Pedir proposta à IA"}
        </Button>
        {error && <p className="text-destructive w-full">{error}</p>}
      </Callout>
    );
  }

  if (refinement.status === "running") return <AiWorking>A IA está preparando uma proposta de enunciado…</AiWorking>;

  if (refinement.proposal) return <ProposalCard proposal={refinement.proposal} />;

  const last = refinement.attempts.at(-1)!;
  return (
    <Callout tone="waiting">
      <p className="font-semibold">{attemptProblem(last)}</p>
      {last.message && <p className="text-muted-foreground text-xs whitespace-pre-wrap">{last.message}</p>}
      <p>Seu progresso continua salvo. Você pode tentar de novo, com a mesma CLI ou outra, ou escrever o enunciado.</p>
      <NewAttempt last={last} open={(cli) => newRefinementAttempt(processId, cli)} onChange={onChange} />
    </Callout>
  );
}

function ProposalCard({ proposal }: { proposal: Proposal }) {
  return (
    <Callout tone="ai" className="gap-5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Badge variant="ai">Sugestão da IA</Badge>
        <span>ainda não confirmada</span>
      </div>
      <p className="font-display max-w-[48ch] text-xl leading-snug font-semibold whitespace-pre-wrap">{proposal.statement}</p>
      <div className="grid gap-x-10 gap-y-5 md:grid-cols-2">
        <ProposalList title="Ambiguidades encontradas" items={proposal.ambiguities} empty="Nenhuma ambiguidade apontada." />
        <ProposalList
          title="Informações faltantes"
          items={proposal.missingInformation}
          empty="Nenhuma informação faltante apontada."
        />
      </div>
    </Callout>
  );
}

function ProposalList({ title, items, empty }: { title: string; items: string[]; empty: string }) {
  return (
    <div className="flex flex-col gap-1">
      <h4 className="text-lg leading-tight font-bold">{title}</h4>
      {items.length === 0 ? (
        <p className="text-muted-foreground">{empty}</p>
      ) : (
        <ul className="flex list-disc flex-col gap-1 pl-5">
          {items.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

function StatementForm({
  processId,
  proposal,
  onChange,
}: {
  processId: string;
  proposal: Proposal | null;
  onChange: () => void;
}) {
  const [draft, setDraft] = useState(proposal?.statement ?? "");
  // O rascunho só conta como vindo da proposta se foi preenchido com ela; o que o usuário escreveu
  // antes de a proposta chegar continua sendo dele.
  const [fromProposal, setFromProposal] = useState(proposal !== null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  const corrected = proposal !== null && fromProposal && draft.trim() !== proposal.statement;

  function adoptProposal(statement: string) {
    setDraft(statement);
    setFromProposal(true);
  }

  // A proposta entra no campo quando chega, sem apagar o que o usuário já tenha escrito
  // (estado ajustado durante a renderização, sem efeito).
  const [seenProposalId, setSeenProposalId] = useState(proposal?.id ?? null);
  if (proposal && proposal.id !== seenProposalId) {
    setSeenProposalId(proposal.id);
    if (draft.trim() === "") adoptProposal(proposal.statement);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(undefined);
    try {
      await confirmProblemStatement(processId, draft, fromProposal ? (proposal?.id ?? null) : null);
      onChange();
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 409) return onChange();
      // O rascunho fica no campo para uma nova tentativa.
      setError("Não foi possível salvar o enunciado. Seu texto continua aqui; tente de novo.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3 pt-2">
      <div className="flex flex-col gap-1">
        <h4 className="text-xl leading-tight font-bold">Seu enunciado</h4>
        <p className="text-muted-foreground">
          {proposal
            ? "Confirme a proposta como veio ou corrija o texto antes de confirmar."
            : "Escreva o enunciado do problema. Ele só passa a valer depois da sua Confirmação."}
        </p>
      </div>
      <Label htmlFor="statement" className="sr-only">
        Enunciado do problema
      </Label>
      <Textarea id="statement" value={draft} onChange={(event) => setDraft(event.target.value)} rows={4} className="min-h-28" />
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        {proposal && (corrected || !fromProposal) && (
          <Button type="button" variant="ghost" size="lg" disabled={saving} onClick={() => adoptProposal(proposal.statement)}>
            {fromProposal ? "Voltar à proposta" : "Usar a proposta"}
          </Button>
        )}
        <Button type="submit" size="lg" disabled={saving || draft.trim() === ""}>
          {saving ? "Confirmando…" : corrected ? "Confirmar enunciado corrigido" : "Confirmar enunciado"}
        </Button>
      </div>
    </form>
  );
}
