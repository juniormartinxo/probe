import { useEffect, useState, type FormEvent } from "react";
import {
  ApiError,
  clis,
  getSettings,
  saveSettings,
  testConnection,
  type Cli,
  type ConnectionTest,
  type Settings,
} from "@/api";
import { TopBar } from "@/components/app-shell";
import { AiWorking, Callout } from "@/components/section";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Skeleton } from "@/components/ui/skeleton";
import { attemptProblem, cliName, usageSummary } from "@/refinement";

// Sugestões de modelo por CLI; qualquer nome que a CLI aceite em --model também vale.
const modelSuggestions: Record<Cli, string[]> = {
  claude: ["sonnet", "opus", "haiku"],
  codex: [],
  grok: [],
  agy: [],
};

const modelHints: Record<Cli, string> = {
  claude: "Um alias, como sonnet, opus ou haiku, ou o nome completo do modelo.",
  codex: "O nome do modelo como o codex aceita em --model.",
  grok: "O nome do modelo como o grok aceita em --model.",
  agy: "O nome do modelo como o agy aceita em --model; agy models lista os disponíveis.",
};

export function SettingsPage() {
  const [saved, setSaved] = useState<Settings>();
  const [loadError, setLoadError] = useState<string>();

  // Abrir a página só lê a configuração; nenhuma chamada à IA acontece aqui.
  useEffect(() => {
    getSettings().then(setSaved, () => setLoadError("Não foi possível carregar a configuração."));
  }, []);

  return (
    <>
      <TopBar here="Configuração" />
      <main className="bg-grid-paper min-h-[calc(100svh-4rem)]">
        <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-10">
          <header className="flex flex-col gap-2 pb-2">
            <h1 className="text-4xl leading-none font-extrabold">Configuração</h1>
            <p className="text-muted-foreground">
              A credencial do executor e a chave do Jev ficam no ambiente do backend e não aparecem aqui.
            </p>
          </header>
          {loadError && (
            <p role="alert" className="text-destructive">
              {loadError}
            </p>
          )}
          {!loadError && saved === undefined && (
            <>
              <p role="status" className="sr-only">
                Carregando…
              </p>
              <Skeleton className="h-96" />
              <Skeleton className="h-56" />
            </>
          )}
          {saved !== undefined && (
            <>
              <CliCard saved={saved} onSaved={setSaved} />
              <ConnectionCard saved={saved} />
            </>
          )}
        </div>
      </main>
    </>
  );
}

function CliCard({ saved: savedSettings, onSaved }: { saved: Settings; onSaved: (settings: Settings) => void }) {
  const [cli, setCli] = useState<Cli>(savedSettings.cli);
  const [models, setModels] = useState(() =>
    Object.fromEntries(clis.map((candidate) => [candidate, savedSettings.models[candidate] ?? ""])) as Record<Cli, string>,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  const [saved, setSaved] = useState(false);
  // Campo vazio é CLI sem modelo escolhido.
  const requested = Object.fromEntries(clis.map((candidate) => [candidate, models[candidate].trim() || null])) as Record<
    Cli,
    string | null
  >;
  const changed = cli !== savedSettings.cli || clis.some((candidate) => requested[candidate] !== savedSettings.models[candidate]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(undefined);
    setSaved(false);
    try {
      onSaved(await saveSettings({ cli, models: requested }));
      setSaved(true);
    } catch (caught) {
      // A escolha fica nos campos para corrigir ou tentar de novo.
      setError(
        caught instanceof ApiError && caught.code === "invalid_model"
          ? "Modelo inválido. Use o alias ou o nome completo do modelo, sem espaços."
          : "Não foi possível salvar. Sua escolha continua aqui; tente de novo.",
      );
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
                <div className="flex flex-col gap-1.5 max-sm:pl-8">
                  <Label htmlFor={`model-${candidate}`} className="text-muted-foreground text-xs font-normal">
                    Modelo
                  </Label>
                  <Input
                    id={`model-${candidate}`}
                    list={`model-suggestions-${candidate}`}
                    value={models[candidate]}
                    placeholder={candidate === cli ? undefined : "sem modelo: a CLI não é usada"}
                    onChange={(event) => {
                      setModels({ ...models, [candidate]: event.target.value });
                      setSaved(false);
                    }}
                    autoComplete="off"
                    spellCheck={false}
                    aria-invalid={error !== undefined}
                  />
                  <datalist id={`model-suggestions-${candidate}`}>
                    {modelSuggestions[candidate].map((suggestion) => (
                      <option key={suggestion} value={suggestion} />
                    ))}
                  </datalist>
                  <p className="text-muted-foreground text-xs">{modelHints[candidate]}</p>
                </div>
              </div>
            ))}
          </RadioGroup>
          {requested[cli] === null && (
            <p className="text-muted-foreground text-sm">Escolha um modelo para o {cliName(cli)} antes de salvar.</p>
          )}
          {error && <p className="text-destructive text-sm">{error}</p>}
          {saved && <p className="text-muted-foreground text-sm">CLI e modelos salvos.</p>}
        </CardContent>
        <CardFooter className="justify-end">
          <Button type="submit" disabled={saving || !changed || requested[cli] === null}>
            {saving ? "Salvando…" : "Salvar"}
          </Button>
        </CardFooter>
      </form>
    </Card>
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
