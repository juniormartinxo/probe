import { Component, type ReactNode } from "react";
import { Link, useLocation } from "react-router";
import { TopBar } from "@/components/app-shell";
import { Button } from "@/components/ui/button";

// Uma exceção ao desenhar a página não derruba o app: a barra do topo continua, e a tela diz o que
// houve e como seguir. Trocar de endereço tenta desenhar de novo.
export function RouteErrorBoundary({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return <ErrorBoundary resetKey={pathname}>{children}</ErrorBoundary>;
}

interface ErrorBoundaryProps {
  resetKey: string;
  children: ReactNode;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidUpdate(previous: ErrorBoundaryProps) {
    if (this.state.failed && previous.resetKey !== this.props.resetKey) this.setState({ failed: false });
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <>
        <TopBar />
        <main className="bg-grid-paper min-h-[calc(100svh-4rem)]">
          <div className="mx-auto flex max-w-3xl flex-col items-start gap-5 px-4 py-10">
            <h1 className="text-4xl leading-none font-extrabold">Não foi possível mostrar esta página</h1>
            <p role="alert" className="max-w-[60ch]">
              Algo falhou ao montar a tela. O que já foi salvo continua guardado; recarregue a página para continuar.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => window.location.reload()}>Recarregar a página</Button>
              <Button asChild variant="ghost">
                <Link to="/">Ver os Processos</Link>
              </Button>
            </div>
          </div>
        </main>
      </>
    );
  }
}
