import { Link } from "react-router";
import { SettingsLink, TopBar } from "@/components/app-shell";
import { Button } from "@/components/ui/button";

// Um endereço que não leva a nenhuma página do app.
export function NotFoundPage() {
  return (
    <>
      <TopBar here="Página não encontrada">
        <SettingsLink />
      </TopBar>
      <main className="bg-grid-paper min-h-[calc(100svh-4rem)]">
        <div className="mx-auto flex max-w-3xl flex-col items-start gap-5 px-4 py-10">
          <h1 className="text-4xl leading-none font-extrabold">Página não encontrada</h1>
          <p className="max-w-[60ch]">Este endereço não leva a nenhuma página do PROBE.</p>
          <Button asChild>
            <Link to="/">Ver os Processos</Link>
          </Button>
        </div>
      </main>
    </>
  );
}
