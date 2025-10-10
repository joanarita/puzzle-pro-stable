import { HistoricoRegistosList } from "@/components/coordenacao/HistoricoRegistosList";
import { usePerformanceMonitor } from "@/hooks/usePerformanceMonitor";

const HistoricoComercial = () => {
  usePerformanceMonitor("Histórico Comercial");

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">Histórico de Registos</h1>
        <p className="text-muted-foreground">
          Visualize todos os seus registos e atividades no sistema
        </p>
      </div>

      <HistoricoRegistosList />
    </div>
  );
};

export default HistoricoComercial;
