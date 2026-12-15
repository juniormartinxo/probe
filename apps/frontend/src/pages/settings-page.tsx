import { useEffect, useState, type FormEvent } from "react";
import { RefreshCwIcon } from "lucide-react";
import {
  clis,
  getModelCatalogs,
  getSettings,
  saveSettings,
  syncModelCatalogs,
  testConnection,
  type Cli,
  type ConnectionTest,
  type ModelCatalogs,
  type ModelSync,
  type Settings,
} from "@/api";
import { AssessorCard } from "@/components/assessor-card";
import { TopBar } from "@/components/app-shell";
import { LoadError } from "@/components/load-error";
import { AiWorking, Callout } from "@/components/section";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate } from "@/lib/format";
import { attemptProblem, cliName, usageSummary } from "@/refinement";

export function SettingsPage() {
  const [saved, setSaved] = useState<Settings>();
  const [catalogs, setCatalogs] = useState<ModelCatalogs>();
  const [loadError, setLoadError] = useState(false);

  // Abrir a página só lê o que está salvo; nenhuma CLI é chamada aqui.
  function load() {
    setLoadError(false);
    Promise.all([getSettings(), getModelCatalogs()]).then(
      ([settings, modelCatalogs]) => {
        setSaved(settings);
        setCatalogs(modelCatalogs);
      },
      () => setLoadError(true),
    );
  }
  useEffect(load, []);

  return (
    <>
      <TopBar here="Configuração" />
      <main className="bg-grid-paper min-h-[calc(100svh-4rem)]">
        <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-10">
          <header className="flex flex-col gap-2 pb-2">
            <h1 className="text-4xl leading-none font-extrabold">Configuração</h1>
            <p className="text-muted-foreground">
              A credencial do executor e as dos avaliadores ficam no ambiente do backend e não aparecem aqui.
            </p>
          </header>
          {loadError && <LoadError onRetry={load}>Não foi possível carregar a configuração.</LoadError>}
          {!loadError && (saved === undefined || catalogs === undefined) && (
            <>
              <p role="status" className="sr-only">
                Carregando…
              </p>
              <Skeleton className="h-96" />
              <Skeleton className="h-56" />
            </>
          )}
          {saved !== undefined && catalogs !== undefined && (
            <>
              <CliCard saved={saved} onSaved={setSaved} catalogs={catalogs} onSynced={setCatalogs} />
              <ConnectionCard saved={saved} />
              <AssessorCard />
            </>
          )}
        </div>
      </main>
    </>
  );
}

function CliCard({
  saved: savedSettings,
  onSaved,
  catalogs,
  onSynced,
}: {
  saved: Settings;
  onSaved: (settings: Settings) => void;
  catalogs: ModelCatalogs;
  onSynced: (catalogs: ModelCatalogs) => void;
}) {
  const [cli, setCli] = useState<Cli>(savedSettings.cli);
  const [models, setModels] = useState(savedSettings.models);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  const [saved, setSaved] = useState(false);
  const changed = cli !== savedSettings.cli || clis.some((candidate) => models[candidate] !== savedSettings.models[candidate]);
  const [syncing, setSyncing] = useState(false);
  const [syncs, setSyncs] = useState<ModelSync[]>([]);
  const [syncError, setSyncError] = useState(false);

  async function handleSync() {
    setSyncing(true);
    setSyncs([]);
    setSyncError(false);
    try {
      const result = await syncModelCatalogs();
      onSynced(result.modelCatalogs);
      setSyncs(result.syncs);
    } catch {
      setSyncError(true);
    } finally {
      setSyncing(false);
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(undefined);
    setSaved(false);
    try {
      onSaved(await saveSettings({ cli, models }));
      setSaved(true);
    } catch {
      setError("Não foi possível salvar. Sua escolha continua aqui; tente de novo.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <form onSubmit={handleSubmit} className="contents">
        <CardHeader>
          <CardTitle>CLI e modelo</CardTitle>
          <CardDescription>
            A CLI marcada atende as próximas chamadas à IA, com o modelo escolhido para ela. Se uma tentativa falhar, você
            pode tentar de novo com outra CLI que tenha modelo; a troca nunca é automática. Cada tentativa já feita mantém
            a CLI e o modelo que usou.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Button type="button" variant="outline" size="sm" disabled={syncing} onClick={handleSync}>
              <RefreshCwIcon aria-hidden className={syncing ? "motion-safe:animate-spin" : undefined} />
              {syncing ? "Sincronizando…" : "Sincronizar modelos"}
            </Button>
            <p className="text-muted-foreground min-w-0 flex-1 basis-64 text-sm">
              Pergunta a cada CLI quais modelos ela oferece à sua conta. Não gera nada nem é cobrado.
            </p>
          </div>
          {syncError && (
            <p role="alert" className="text-destructive text-sm">
              Não foi possível falar com o backend para sincronizar os modelos.
            </p>
          )}
          <RadioGroup
            value={cli}
            onValueChange={(value) => {
              setCli(value as Cli);
              setSaved(false);
            }}
            className="gap-0 divide-y border-y"
          >
            {clis.map((candidate) => (
              <div key={candidate} className="grid gap-x-6 gap-y-3 py-5 sm:grid-cols-[11rem_1fr]">
                <div className="flex items-start gap-3 sm:pt-7">
                  <RadioGroupItem value={candidate} id={`cli-${candidate}`} className="mt-0.5" />
                  <Label htmlFor={`cli-${candidate}`} className="text-base">
                    {cliName(candidate)}
                  </Label>
                </div>
                <ModelField
                  cli={candidate}
                  model={models[candidate]}
                  savedModel={savedSettings.models[candidate]}
                  catalog={catalogs[candidate]}
                  sync={syncs.find((sync) => sync.cli === candidate)}
                  onChange={(model) => {
                    setModels({ ...models, [candidate]: model });
                    setSaved(false);
                  }}
                />
              </div>
            ))}
          </RadioGroup>
          {models[cli] === null && (
            <p className="text-muted-foreground text-sm">Escolha um modelo para o {cliName(cli)} antes de salvar.</p>
          )}
          {error && <p className="text-destructive text-sm">{error}</p>}
          {saved && <p className="text-muted-foreground text-sm">CLI e modelos salvos.</p>}
        </CardContent>
        <CardFooter className="justify-end">
          <Button type="submit" disabled={saving || !changed || models[cli] === null}>
            {saving ? "Salvando…" : "Salvar"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}

function ModelField({
  cli,
  model,
  savedModel,
  catalog,
  sync,
  onChange,
}: {
  cli: Cli;
  model: string | null;
  savedModel: string | null;
  catalog: ModelCatalogs[Cli];
  sync: ModelSync | undefined;
  onChange: (model: string | null) => void;
}) {
  const id = `model-${cli}`;
  const listed = catalog?.models ?? [];
  const isListed = (candidate: string) => listed.some((option) => option.id === candidate);
  // O modelo salvo continua no select mesmo fora da lista: sincronizar nunca troca a escolha sozinho.
  const unlisted = savedModel !== null && !isListed(savedModel) ? savedModel : null;
  const outOfList = catalog !== null && model !== null && !isListed(model);

  return (
    <div className="flex min-w-0 flex-col gap-1.5 max-sm:pl-8">
      <Label htmlFor={id} className="text-muted-foreground text-xs font-normal">
        Modelo
      </Label>
      <NativeSelect
        id={id}
        className="w-full"
        value={model ?? ""}
        onChange={(event) => onChange(event.target.value || null)}
        aria-describedby={`${id}-status`}
      >
        <option value="">Sem modelo: a CLI não é usada</option>
        {unlisted !== null && (
          <option value={unlisted}>
            {unlisted}
            {catalog !== null ? " (fora da lista)" : ""}
          </option>
        )}
        {listed.map((option) => (
          <option key={option.id} value={option.id}>
            {option.name === option.id ? option.id : `${option.name} · ${option.id}`}
          </option>
        ))}
      </NativeSelect>
      <div id={`${id}-status`} className="flex flex-col gap-1 text-xs">
        {outOfList && (
          <p className="text-destructive">
            O {cliName(cli)} não listou “{model}”. A chamada pode falhar; escolha um modelo da lista.
          </p>
        )}
        {sync && sync.status !== "completed" && (
          <p role="alert" className="text-destructive">
            Não sincronizou. {sync.status === "timed_out" ? "A CLI demorou demais para responder." : attemptProblem(sync)}
            {sync.message && ` ${sync.message}`}
          </p>
        )}
        <p className="text-muted-foreground">
          {catalog === null
            ? "Lista ainda não sincronizada."
            : `${listed.length} ${listed.length === 1 ? "modelo" : "modelos"} na sincronização de ${formatDate(catalog.syncedAt)}.`}
        </p>
      </div>
    </div>
  );
}

function ConnectionCard({ saved }: { saved: Settings }) {
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState<ConnectionTest>();
  const [error, setError] = useState<string>();

  async function handleTest() {
    setTesting(true);
    setResult(undefined);
    setError(undefined);
    try {
      setResult(await testConnection());
    } catch {
      setError("Não foi possível falar com o backend para testar a conexão.");
    } finally {
      setTesting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Conexão</CardTitle>
        <CardDescription>
          Pede uma resposta curta ao {cliName(saved.cli)}, pelo executor, com o modelo salvo ({saved.models[saved.cli]}) e a
          conta com que a CLI está autenticada no host. É uma chamada paga e só acontece quando você clica.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        {testing && <AiWorking>Testando a conexão…</AiWorking>}
        {result && <ConnectionResult result={result} />}
        {error && <p className="text-destructive text-sm">{error}</p>}
      </CardContent>
      <CardFooter className="justify-end">
        <Button variant="outline" disabled={testing} onClick={handleTest}>
          {testing ? "Testando…" : "Testar conexão"}
        </Button>
      </CardFooter>
    </Card>
  );
}

function ConnectionResult({ result }: { result: ConnectionTest }) {
  const used = `${cliName(result.cli)} · ${result.model} · ${usageSummary(result.usage)}`;
  if (result.status === "completed") {
    return (
      <Callout className="border-moss/40 bg-moss-soft gap-1">
        <p className="font-semibold">A conexão está funcionando.</p>
        <p className="text-xs">{used}</p>
      </Callout>
    );
  }
  return (
    <Callout tone="danger" className="gap-1">
      <p className="font-semibold">{attemptProblem(result)}</p>
      {result.message && <p className="text-xs whitespace-pre-wrap">{result.message}</p>}
      <p className="text-xs">{used}</p>
    </Callout>
  );
}
