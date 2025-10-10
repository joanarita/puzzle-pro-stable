import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { B2BSimulator as B2BSimulatorComponent } from '@/components/b2b/B2BSimulator';
import { CreateContractModal } from '@/components/b2b/CreateContractModal';
import { useCRMB2B } from '@/hooks/useCRMB2B';
import { toast } from 'sonner';
import { usePerformanceMonitor } from '@/hooks/usePerformanceMonitor';

export default function B2BSimulator() {
  usePerformanceMonitor('Simulador de Comissões');
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { partners, refetch } = useCRMB2B();
  
  // Pre-fill data from URL params if coming from CRM
  const consumoMensal = searchParams.get('consumo');
  const duracaoMeses = searchParams.get('duracao');
  const margem = searchParams.get('margem');

  // Modal state
  const [isContractModalOpen, setIsContractModalOpen] = useState(false);
  const [simulationData, setSimulationData] = useState<{
    consumo_mensal_kwh: number;
    duracao_meses: number;
    cma_kwh: number;
    k_margem: number;
    comissao_estimada: number;
    has_partner?: boolean;
    partner_margin?: number;
    partner_value?: number;
    kam_value: number;
  } | null>(null);

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center">
          <span className="text-white text-xl">🔢</span>
        </div>
        <div>
          <h1 className="text-3xl font-bold">Simulador B2B</h1>
          <p className="text-muted-foreground">Calcule comissões com base em diferentes cenários</p>
        </div>
      </div>

      <B2BSimulatorComponent 
        prefilledData={consumoMensal && duracaoMeses ? {
          consumo_mensal_kwh: parseInt(consumoMensal),
          duracao_meses: parseInt(duracaoMeses),
          k_margem: margem ? parseInt(margem) : 15
        } : undefined}
        onCreateContract={(data) => {
          setSimulationData({
            consumo_mensal_kwh: data.consumo_mensal_kwh,
            duracao_meses: data.duracao_meses,
            cma_kwh: data.consumo_mensal_kwh * data.duracao_meses,
            k_margem: data.k_margem,
            comissao_estimada: data.comissao_estimada,
            has_partner: data.has_partner,
            partner_margin: data.partner_margin,
            partner_value: data.partner_value,
            kam_value: data.kam_value
          });
          setIsContractModalOpen(true);
        }}
      />

      {/* Contract Creation Modal */}
      {simulationData && (
        <CreateContractModal
          isOpen={isContractModalOpen}
          onClose={() => setIsContractModalOpen(false)}
          simulationData={simulationData}
          partners={partners.filter(p => p.estado === 'fechado_ganho')} // Only approved partners
          onSuccess={() => {
            toast.success('A redirecionar para o CRM B2B...');
            setTimeout(() => {
              navigate('/kam/crm-b2b');
            }, 1000);
          }}
        />
      )}
    </div>
  );
}