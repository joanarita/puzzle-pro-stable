import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

// Legacy type for backwards compatibility (not used in new Direction dashboard)
export interface MGMParameters {
  id: string;
  prazo_contacto_inicial_horas: number;
  prazo_expansao_rede_horas: number;
  prazo_follow_up_perda_horas: number;
  prazo_reativacao_horas: number;
  num_contactos_expansao: number;
  dias_inatividade_reativacao: number;
  contactos_convertidos_por_peca: number;
  tarefas_concluidas_por_progresso: number;
  ativo: boolean;
  created_at: string;
  updated_at: string;
  created_by: string;
}

export interface GlobalStats {
  mgm_mes: number;
  mgm_mes_anterior: number;
  variacao_pct: number | null;
  participacao_mgm_pct: number;
}

export interface RiskStore {
  loja_id: string;
  loja_nome: string;
  contratos_ate_hoje: number;
  previsao_fim_mes: number;
  status: string;
}

export interface KAMStats {
  total_kams: number;
  abaixo_50: number;
  pct_abaixo_50: number;
}

export interface TopStore {
  loja_id: string;
  loja_nome: string;
  contratos_mes: number;
}

export interface TopPerson {
  user_id: string;
  nome: string;
  role: string;
  contratos_mes: number;
}

export interface DecliningStore {
  loja_id: string;
  loja_nome: string;
  mes_atual: number;
  mes_anterior: number;
  variacao: number;
}

export interface OriginConcentration {
  origem: string;
  count: number;
  percentage: number;
}

export interface MGMDirectionData {
  global: GlobalStats;
  riskStores: RiskStore[];
  kamsStats: KAMStats;
  topStores: TopStore[];
  topPeople: TopPerson[];
  decliningStores: DecliningStore[];
  recommendations: {
    rec1: string;
    rec2: string;
    rec3: string;
  };
  originConcentration: OriginConcentration[];
}

export function useMGMDirection() {
  return useQuery({
    queryKey: ["mgm-direction"],
    queryFn: async (): Promise<MGMDirectionData> => {
      const today = new Date().toISOString().split('T')[0];
      const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];
      const startOfPrevMonth = new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1).toISOString().split('T')[0];
      const endOfPrevMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 0).toISOString().split('T')[0];

      // A) Global Stats
      const { data: mgmAtual } = await supabase
        .from("rede_mgm")
        .select("id")
        .eq("estado", "convertido")
        .gte("updated_at", startOfMonth);

      const { data: mgmAnterior } = await supabase
        .from("rede_mgm")
        .select("id")
        .eq("estado", "convertido")
        .gte("updated_at", startOfPrevMonth)
        .lte("updated_at", endOfPrevMonth);

      const { data: totalB2C } = await supabase
        .from("registos_diarios")
        .select("contratos_energia, contratos_gas, contratos_solares")
        .eq("status", "aprovado")
        .gte("data_registo", startOfMonth);

      const mgmMes = mgmAtual?.length || 0;
      const mgmMesAnterior = mgmAnterior?.length || 0;
      const variacaoPct = mgmMesAnterior > 0 ? ((mgmMes - mgmMesAnterior) / mgmMesAnterior) * 100 : null;
      
      const totalContratos = totalB2C?.reduce((sum, r) => 
        sum + (r.contratos_energia || 0) + (r.contratos_gas || 0) + (r.contratos_solares || 0), 0) || 0;
      const participacaoMgmPct = totalContratos > 0 ? (mgmMes / totalContratos) * 100 : 0;

      // B) Risk Stores
      const { data: lojas } = await supabase.from("lojas").select("id, nome");
      
      const { data: contratosPorLoja } = await supabase
        .from("registos_diarios")
        .select("user_id, contratos_energia, contratos_gas, contratos_solares, profiles!registos_diarios_user_id_fkey(loja_id, role)")
        .eq("status", "aprovado")
        .gte("data_registo", startOfMonth);

      const currentDay = new Date().getDate();
      const daysInMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
      
      const lojaContratos: Record<string, number> = {};
      contratosPorLoja?.forEach((r: any) => {
        if (r.profiles?.role === 'comercial' && r.profiles?.loja_id) {
          const total = (r.contratos_energia || 0) + (r.contratos_gas || 0) + (r.contratos_solares || 0);
          lojaContratos[r.profiles.loja_id] = (lojaContratos[r.profiles.loja_id] || 0) + total;
        }
      });

      const riskStores: RiskStore[] = lojas?.map(loja => {
        const contratosAteHoje = lojaContratos[loja.id] || 0;
        const previsaoFimMes = currentDay > 0 ? Math.round((contratosAteHoje / currentDay) * daysInMonth) : 0;
        const status = previsaoFimMes < 63 ? 'RISCO' : 'OK';
        
        return {
          loja_id: loja.id,
          loja_nome: loja.nome,
          contratos_ate_hoje: contratosAteHoje,
          previsao_fim_mes: previsaoFimMes,
          status
        };
      }).sort((a, b) => {
        if (a.status !== b.status) return a.status === 'RISCO' ? -1 : 1;
        return a.previsao_fim_mes - b.previsao_fim_mes;
      }) || [];

      // C) KAM Stats
      const { data: kams } = await supabase
        .from("profiles")
        .select("user_id")
        .eq("role", "kam")
        .eq("estado", "ativo");

      const { data: kamContratos } = await supabase
        .from("rede_mgm")
        .select("comercial_id")
        .eq("estado", "convertido")
        .gte("updated_at", startOfMonth)
        .in("comercial_id", kams?.map(k => k.user_id) || []);

      const kamContratosCount: Record<string, number> = {};
      kamContratos?.forEach((k: any) => {
        kamContratosCount[k.comercial_id] = (kamContratosCount[k.comercial_id] || 0) + 1;
      });

      const totalKams = kams?.length || 0;
      const abaixo50 = kams?.filter(k => (kamContratosCount[k.user_id] || 0) < 50).length || 0;
      const pctAbaixo50 = totalKams > 0 ? (abaixo50 / totalKams) * 100 : 0;

      // D) Top Stores
      const topStores: TopStore[] = Object.entries(lojaContratos)
        .map(([lojaId, contratos]) => ({
          loja_id: lojaId,
          loja_nome: lojas?.find(l => l.id === lojaId)?.nome || 'Desconhecida',
          contratos_mes: contratos
        }))
        .sort((a, b) => b.contratos_mes - a.contratos_mes)
        .slice(0, 10);

      // Top People
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, nome, role");

      const pessoaContratos: Record<string, number> = {};
      const { data: todosMGM } = await supabase
        .from("rede_mgm")
        .select("comercial_id")
        .eq("estado", "convertido")
        .gte("updated_at", startOfMonth);

      todosMGM?.forEach((r: any) => {
        pessoaContratos[r.comercial_id] = (pessoaContratos[r.comercial_id] || 0) + 1;
      });

      const topPeople: TopPerson[] = Object.entries(pessoaContratos)
        .map(([userId, contratos]) => {
          const profile = profiles?.find(p => p.user_id === userId);
          return {
            user_id: userId,
            nome: profile?.nome || 'Desconhecido',
            role: profile?.role || 'N/A',
            contratos_mes: contratos
          };
        })
        .sort((a, b) => b.contratos_mes - a.contratos_mes)
        .slice(0, 10);

      // Declining Stores
      const { data: contratosPrevMonth } = await supabase
        .from("registos_diarios")
        .select("user_id, contratos_energia, contratos_gas, contratos_solares, profiles!registos_diarios_user_id_fkey(loja_id, role)")
        .eq("status", "aprovado")
        .gte("data_registo", startOfPrevMonth)
        .lte("data_registo", endOfPrevMonth);

      const lojaPrevMonth: Record<string, number> = {};
      contratosPrevMonth?.forEach((r: any) => {
        if (r.profiles?.role === 'comercial' && r.profiles?.loja_id) {
          const total = (r.contratos_energia || 0) + (r.contratos_gas || 0) + (r.contratos_solares || 0);
          lojaPrevMonth[r.profiles.loja_id] = (lojaPrevMonth[r.profiles.loja_id] || 0) + total;
        }
      });

      const decliningStores: DecliningStore[] = lojas?.map(loja => {
        const mesAtual = lojaContratos[loja.id] || 0;
        const mesAnterior = lojaPrevMonth[loja.id] || 0;
        return {
          loja_id: loja.id,
          loja_nome: loja.nome,
          mes_atual: mesAtual,
          mes_anterior: mesAnterior,
          variacao: mesAtual - mesAnterior
        };
      }).sort((a, b) => a.variacao - b.variacao).slice(0, 5) || [];

      // Origin Concentration
      const totalMGM = mgmMes;
      const originConcentration: OriginConcentration[] = [
        { origem: 'MGM', count: totalMGM, percentage: participacaoMgmPct },
        { origem: 'Outros', count: totalContratos - totalMGM, percentage: 100 - participacaoMgmPct }
      ];

      // Recommendations
      const lojaMaisEmQueda = decliningStores[0];
      const recommendations = {
        rec1: participacaoMgmPct < 40 
          ? '🔗 MGM abaixo de 40% do B2C: lançar incentivo de referidos e reforçar captação.'
          : '✅ Contribuição MGM saudável.',
        rec2: lojaMaisEmQueda 
          ? `🏬 Loja a cair: ${lojaMaisEmQueda.loja_nome}. Avaliar reforço temporário.`
          : '🏬 Sem lojas em queda significativa.',
        rec3: '🎯 Prioridade: garantir metas diárias (3 comerciais / 2 KAMs) em todas as equipas.'
      };

      return {
        global: {
          mgm_mes: mgmMes,
          mgm_mes_anterior: mgmMesAnterior,
          variacao_pct: variacaoPct,
          participacao_mgm_pct: participacaoMgmPct
        },
        riskStores,
        kamsStats: {
          total_kams: totalKams,
          abaixo_50: abaixo50,
          pct_abaixo_50: pctAbaixo50
        },
        topStores,
        topPeople,
        decliningStores,
        recommendations,
        originConcentration
      };
    },
    refetchInterval: 60000,
  });
}
