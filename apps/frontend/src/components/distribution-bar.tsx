import type { AssessmentChoice } from "@/api";
import { cn } from "@/lib/utils";

const percent = (value: number) => `${Math.round(value * 100)}%`;

// A voz do avaliador: a distribuição das probabilidades como veio. `yesIs` diz se o "sim" é boa notícia
// (cobre, é compatível) ou má (viola, conflita, afeta); "insuficiente" é sempre âmbar.
export function DistributionBar({
  probabilities: { yes, no, insufficient },
  yesIs,
  className,
}: {
  probabilities: Record<AssessmentChoice, number>;
  yesIs: "good" | "bad";
  className?: string;
}) {
  const good = "bg-moss";
  const bad = "bg-signal";
  const parts = [
    { key: "sim", value: yes, color: yesIs === "good" ? good : bad },
    { key: "não", value: no, color: yesIs === "good" ? bad : good },
    { key: "insuficiente", value: insufficient, color: "bg-amber" },
  ];
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <div aria-hidden className="bg-border flex h-2 gap-0.5 overflow-hidden rounded-full">
        {/* Sem os zerados: cada um deixaria o seu espaço no fim da barra. */}
        {parts.filter((part) => part.value > 0).map((part) => (
          <span key={part.key} className={part.color} style={{ width: `${part.value * 100}%` }} />
        ))}
      </div>
      <p className="text-muted-foreground flex flex-wrap gap-x-4 text-xs tabular-nums">
        {parts.map((part) => (
          <span key={part.key} className="inline-flex items-center gap-1.5">
            <span aria-hidden className={cn("size-2 rounded-[2px]", part.color)} />
            {part.key} {percent(part.value)}
          </span>
        ))}
      </p>
    </div>
  );
}
