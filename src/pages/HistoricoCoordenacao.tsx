import { HistoricoRegistosList } from "@/components/coordenacao/HistoricoRegistosList";
import { usePerformanceMonitor } from "@/hooks/usePerformanceMonitor";

const HistoricoCoordenacao = () => {
  usePerformanceMonitor("Histórico Coordenação");

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">Histórico de Registos da Equipa</h1>
        <p className="text-muted-foreground">
          Visualize todos os registos e atividades da sua equipa
        </p>
      </div>

      <HistoricoRegistosList />
    </div>
  );
};

export default HistoricoCoordenacao;
