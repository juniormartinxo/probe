import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Uma carga que falhou: diz o que não veio e oferece tentar de novo, sem recarregar a página.
export function LoadError({ className, onRetry, children }: { className?: string; onRetry: () => void; children: ReactNode }) {
  return (
    <div className={cn("flex flex-col items-start gap-3", className)}>
      <p role="alert" className="text-destructive">
        {children}
      </p>
      <Button variant="outline" size="sm" onClick={onRetry}>
        Tentar de novo
      </Button>
    </div>
  );
}
