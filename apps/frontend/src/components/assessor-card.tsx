import { useEffect, useState, type FormEvent } from "react";
import {
  activateAssessor,
  getAssessorSettings,
  testAssessor,
  type AssessorConnectionTest,
  type AssessorId,
  type AssessorSettings,
} from "@/api";
import { assessmentProblem, assessorKeyVariables, assessorName } from "@/assessor";
import { Callout } from "@/components/section";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Skeleton } from "@/components/ui/skeleton";

// O avaliador ativo, escolhido entre os que têm credencial. O modelo e a credencial vêm do .env.local:
// a tela só mostra se a credencial existe.
export function AssessorCard() {
  const [settings, setSettings] = useState<AssessorSettings>();
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    getAssessorSettings().then(setSettings, () => setLoadError(true));
  }, []);

  if (loadError) {
    return (
      <p role="alert" className="text-destructive">
        Não foi possível carregar os avaliadores.
      </p>
    );
  }
  return settings ? <AssessorForm settings={settings} onSaved={setSettings} /> : <Skeleton className="h-72" />;
}

function AssessorForm({ settings, onSaved }: { settings: AssessorSettings; onSaved: (settings: AssessorSettings) => void }) {
  const [chosen, setChosen] = useState<AssessorId>(settings.active);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setSaved(false);
    setError(false);
    try {
      onSaved(await activateAssessor(chosen));
      setSaved(true);
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <form onSubmit={handleSubmit} className="contents">
        <CardHeader>
          <CardTitle>Avaliador</CardTitle>
          <CardDescription>
            O avaliador marcado faz as próximas Avaliações. Se uma falhar, você pode ativar outro aqui e tentar de novo; a
            troca nunca é automática. Cada Avaliação já feita mantém o avaliador que a fez. As credenciais e os modelos vêm do
            .env.local.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <RadioGroup
            aria-label="Avaliador ativo"
            value={chosen}
            onValueChange={(value) => {
              setChosen(value as AssessorId);
              setSaved(false);
            }}
            className="gap-0 divide-y border-y"
          >
            {settings.assessors.map((assessor) => (
              <AssessorRow key={assessor.id} assessor={assessor} />
            ))}
          </RadioGroup>
          {error && <p className="text-destructive text-sm">Não foi possível salvar. Sua escolha continua aqui; tente de novo.</p>}
          {saved && <p className="text-muted-foreground text-sm">O {assessorName(settings.active)} faz as próximas Avaliações.</p>}
        </CardContent>
        <CardFooter className="justify-end">
          <Button type="submit" disabled={saving || chosen === settings.active}>
            {saving ? "Salvando…" : "Salvar"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}

function AssessorRow({ assessor: { id, model, configured } }: { assessor: AssessorSettings["assessors"][number] }) {
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState<AssessorConnectionTest>();
  const [error, setError] = useState(false);
  const variables = assessorKeyVariables[id];

  async function handleTest() {
    setTesting(true);
    setResult(undefined);
    setError(false);
    try {
      setResult(await testAssessor(id));
    } catch {
      setError(true);
    } finally {
      setTesting(false);
    }
  }

  return (
    <div className="grid gap-x-6 gap-y-3 py-5 sm:grid-cols-[11rem_1fr]">
      <div className="flex items-start gap-3">
        <RadioGroupItem value={id} id={`assessor-${id}`} disabled={!configured} className="mt-0.5" />
        <Label htmlFor={`assessor-${id}`} className="text-base">
          {assessorName(id)}
        </Label>
      </div>
      <div className="flex min-w-0 flex-col gap-3 max-sm:pl-8">
        {configured ? (
          <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
            <div className="min-w-0 text-sm">
              <p className="break-words">
                Modelo <span className="font-semibold">{model}</span>
              </p>
              <p className="text-muted-foreground text-xs">Credencial definida. O teste é uma chamada paga pequena.</p>
            </div>
            <Button type="button" variant="outline" size="sm" disabled={testing} onClick={handleTest} aria-label={`Testar o ${assessorName(id)}`}>
              {testing ? "Testando…" : "Testar"}
            </Button>
          </div>
        ) : (
          <p className="text-muted-foreground text-sm">
            Sem credencial. Defina{" "}
            {variables.map((variable, index) => (
              <span key={variable}>
                {index > 0 && " e "}
                <code className="break-words">{variable}</code>
              </span>
            ))}{" "}
            no .env.local e rode make up.
          </p>
        )}
        <div role="status" className="empty:hidden">
          {result && <TestResult result={result} />}
          {error && <p className="text-destructive text-sm">Não foi possível falar com o backend para testar o avaliador.</p>}
        </div>
      </div>
    </div>
  );
}

function TestResult({ result }: { result: AssessorConnectionTest }) {
  if (result.status === "completed") {
    return (
      <Callout className="border-moss/40 bg-moss-soft gap-1">
        <p className="font-semibold">O {assessorName(result.assessor)} está respondendo.</p>
        <p className="text-xs">Modelo que respondeu: {result.assessorModel}</p>
      </Callout>
    );
  }
  return (
    <Callout tone="danger" className="gap-1">
      <p className="font-semibold">{assessmentProblem(result)}</p>
      {result.message && <p className="text-xs whitespace-pre-wrap">{result.message}</p>}
    </Callout>
  );
}
