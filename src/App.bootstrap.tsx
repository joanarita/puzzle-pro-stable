import { Component, ReactNode } from "react";
import { BrowserRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "@/hooks/useAuth";
import { ThemeProvider } from "@/components/theme-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { MotivationalMessagesProvider } from "@/components/MotivationalMessagesProvider";
import { Toaster } from "@/components/ui/sonner";
import AppRoutes from "@/routes/AppRoutes";

// Error Boundary to catch React initialization errors
class ErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; error: Error | null }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: any) {
    console.error("React Error Boundary caught:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: "20px", fontFamily: "system-ui" }}>
          <h1>Erro de Inicialização</h1>
          <p>Ocorreu um erro ao inicializar a aplicação.</p>
          <pre style={{ background: "#f5f5f5", padding: "10px", overflow: "auto" }}>
            {this.state.error?.message}
          </pre>
          <button onClick={() => window.location.reload()}>Recarregar Página</button>
        </div>
      );
    }

    return this.props.children;
  }
}

// ✅ Instância única do QueryClient com opções padrão
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export function AppBootstrap() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <AuthProvider>
            <ThemeProvider>
              <TooltipProvider>
                <MotivationalMessagesProvider>
                  <Toaster />
                  <AppRoutes />
                </MotivationalMessagesProvider>
              </TooltipProvider>
            </ThemeProvider>
          </AuthProvider>
        </BrowserRouter>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
