import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { createProcess, listProcesses, requestRefinement, type ListedProcess } from "@/api";
import { SettingsLink, StageTiles, TopBar } from "@/components/app-shell";
import { LoadError } from "@/components/load-error";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { formatDate } from "@/lib/format";
import { derivationText, stageName, stages, statusName } from "@/stages";

export function ProcessesPage() {
  const navigate = useNavigate();
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string>();
  const [processes, setProcesses] = useState<ListedProcess[]>();
  const [listError, setListError] = useState(false);

  function loadProcesses() {
    setListError(false);
    listProcesses().then(setProcesses, () => setListError(true));
  }
  useEffect(loadProcesses, []);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setCreating(true);
    setCreateError(undefined);
    try {
      const process = await createProcess(description);
      // Descrito o problema, a IA já começa a propor um enunciado. Se o pedido falhar, a página
      // do Processo oferece pedir de novo.
      await requestRefinement(process.id).catch(() => undefined);
      navigate(`/processes/${process.id}`);
    } catch {
      // O texto fica no campo para uma nova tentativa.
      setCreateError("Não foi possível criar o Processo. Seu texto continua aqui; tente de novo.");
      setCreating(false);
    }
  }

  return (
    <>
      <TopBar>
        <SettingsLink />
      </TopBar>
      <main className="lg:flex">
        {/* Descrever o problema é abrir a primeira coluna: o cabeçalho é o de uma Etapa atual. */}
        <section className="bg-card border-b lg:sticky lg:top-16 lg:h-[calc(100svh-4rem)] lg:w-[min(42%,38rem)] lg:shrink-0 lg:overflow-y-auto lg:border-r lg:border-b-0">
          <form onSubmit={handleSubmit} className="flex min-h-full flex-col">
            <div className="bg-primary flex flex-col gap-3 px-4 py-8 text-white sm:px-8 lg:py-10">
              <h1 className="text-5xl leading-none font-extrabold">Novo Processo</h1>
              <p className="max-w-[46ch]">Descreva o problema com suas palavras. O texto fica guardado exatamente como digitado.</p>
            </div>
            <div className="flex flex-1 flex-col gap-3 px-4 py-7 sm:px-8">
              <Label htmlFor="description">Descrição do problema</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                rows={6}
                className="min-h-44"
              />
              {createError && (
                <p role="alert" className="text-destructive text-sm">
                  {createError}
                </p>
              )}
              <Button type="submit" size="lg" className="self-end" disabled={creating || description.trim() === ""}>
                {creating ? "Criando…" : "Criar Processo"}
              </Button>
            </div>
            <ul className="text-muted-foreground flex flex-wrap gap-x-5 gap-y-1 border-t px-4 py-5 text-xs sm:px-8">
              {stages.map(({ stage, name }) => (
                <li key={stage}>
                  <span className="font-display text-foreground text-base font-extrabold">{stage}</span> {name}
                </li>
              ))}
            </ul>
          </form>
        </section>

        <section className="bg-grid-paper min-w-0 flex-1 px-4 py-8 sm:px-8 lg:min-h-[calc(100svh-4rem)] lg:px-10 lg:py-10">
          <h2 className="text-3xl leading-none font-bold">Processos</h2>
          {listError && (
            <LoadError className="mt-5" onRetry={loadProcesses}>
              Não foi possível carregar os Processos.
            </LoadError>
          )}
          {processes === undefined && !listError && (
            <div className="mt-6 flex flex-col gap-3">
              <p role="status" className="sr-only">
                Carregando…
              </p>
              <Skeleton className="h-28" />
              <Skeleton className="h-28" />
              <Skeleton className="h-28" />
            </div>
          )}
          {processes?.length === 0 && (
            <p className="text-muted-foreground mt-5 max-w-[52ch]">Nenhum Processo ainda. O primeiro começa pela descrição do problema.</p>
          )}
          <ul className="mt-6 flex flex-col gap-3">
            {processes?.map((process) => (
              <li key={process.id}>
                <Link
                  to={`/processes/${process.id}`}
                  className="bg-card hover:border-foreground focus-visible:ring-ring/50 flex flex-col gap-4 rounded-lg border p-5 transition-colors outline-none focus-visible:ring-[3px]"
                >
                  <span className="line-clamp-2 max-w-[72ch] text-base leading-snug font-semibold whitespace-pre-wrap">
                    {process.originalDescription}
                  </span>
                  <span className="flex flex-wrap items-center gap-x-4 gap-y-3">
                    <StageTiles current={process.currentStage} status={process.status} />
                    <span className="text-muted-foreground text-xs">
                      {process.status === "open" && `Etapa ${process.currentStage} · ${stageName(process.currentStage)} · `}
                      {statusName(process.status)} · {formatDate(process.createdAt)}
                    </span>
                    {process.derivation && <Badge variant="secondary">{derivationText[process.derivation.kind]}</Badge>}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </>
  );
}
