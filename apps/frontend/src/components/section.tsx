import type { ReactNode } from "react";
import { TriangleAlertIcon } from "lucide-react";
import { cn } from "@/lib/utils";

// Uma parte do trabalho dentro da coluna aberta: título, explicação curta e conteúdo, separada da
// anterior por uma linha. `attention`: pede a decisão do usuário e bloqueia a Confirmação da Etapa.
export function StepSection({
  id,
  title,
  description,
  attention = false,
  children,
}: {
  id?: string;
  title: ReactNode;
  description?: ReactNode;
  attention?: boolean;
  children?: ReactNode;
}) {
  return (
    <section
      id={id}
      tabIndex={id ? -1 : undefined}
      className={cn(
        "flex scroll-mt-44 flex-col gap-5 text-sm outline-none",
        attention ? "border-signal-line bg-signal-soft rounded-lg border p-5 sm:p-6" : "border-t pt-8 first:border-t-0 first:pt-0",
      )}
    >
      <header className="flex flex-col gap-1">
        <h3 className="flex items-center gap-2 text-2xl leading-tight font-bold">
          {attention && <TriangleAlertIcon aria-hidden className="text-destructive size-5 shrink-0" />}
          {title}
        </h3>
        {description && <p className="text-muted-foreground max-w-[72ch]">{description}</p>}
      </header>
      {children}
    </section>
  );
}

const calloutTone = {
  // O que a IA sugere, sempre tracejado, até o usuário aceitar.
  ai: "border-dashed border-primary bg-cobalt-soft",
  neutral: "bg-card",
  // Algo falhou ou espera uma decisão.
  waiting: "border-amber/50 bg-amber-soft/60",
  danger: "border-signal-line bg-signal-soft",
} as const;

export function Callout({
  tone = "neutral",
  className,
  children,
}: {
  tone?: keyof typeof calloutTone;
  className?: string;
  children: ReactNode;
}) {
  return <div className={cn("flex flex-col gap-3 rounded-lg border p-4 text-sm sm:p-5", calloutTone[tone], className)}>{children}</div>;
}

// A IA está trabalhando: o tracejado dela anda até a tentativa terminar.
export function AiWorking({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="ai-working bg-cobalt-soft text-cobalt-deep px-5 py-5 text-sm font-semibold">
      {children}
    </p>
  );
}
