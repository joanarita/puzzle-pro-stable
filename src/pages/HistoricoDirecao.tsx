import { HistoricoRegistosList } from "@/components/coordenacao/HistoricoRegistosList";
import { usePerformanceMonitor } from "@/hooks/usePerformanceMonitor";

const HistoricoDirecao = () => {
  usePerformanceMonitor("Histórico Direção");

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">Histórico Global de Registos</h1>
        <p className="text-muted-foreground">
          Visualize todos os registos e atividades de toda a organização
        </p>
      </div>

      <HistoricoRegistosList />
    </div>
  );
};

export default HistoricoDirecao;
