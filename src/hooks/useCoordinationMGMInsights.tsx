import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface DisciplinaDiaria {
  comerciais_ok_contactos: number;
  comerciais_ok_fechos: number;
  kams_ok_fechos: number;
  total_comerciais: number;
  total_kams: number;
  pct_comerciais_contactos: number;
  pct_comerciais_fechos: number;
  pct_kams_fechos: number;
}

export interface AlertaAcao {
  users_sem_contactos: Array<{ user_id: string; nome: string; role: string }>;
  users_sem_fechos: Array<{ user_id: string; nome: string; role: string; meta: number }>;
  contactos_sem_followup: Array<{ user_id: string; nome: string; pendentes: number }>;
  redes_mortas: Array<{ user_id: string; nome: string; redes: number }>;
}

export interface ConversaoRitmo {
  por_loja: Array<{
    loja_id: string;
    loja_nome: string;
    contactos_mes: number;
    contratos_mes: number;
    taxa_conversao: number;
    gap_positivo: number;
    gap_excelente: number;
  }>;
}

export interface PrioridadesSemana {
  pessoas_intervir: Array<{ user_id: string; nome: string; conversao: number; pendentes: number }>;
  lojas_risco: Array<{ loja_id: string; loja_nome: string; contratos: number; gap: number }>;
}

export interface Rankings {
  lojas: Array<{ loja_id: string; loja_nome: string; contratos: number; posicao: number }>;
  pessoas: Array<{ user_id: string; nome: string; role: string; contratos: number; posicao: number }>;
}

export interface CoordinationMGMInsights {
  disciplina: DisciplinaDiaria;
  alertas: AlertaAcao;
  conversao: ConversaoRitmo;
  prioridades: PrioridadesSemana;
  rankings: Rankings;
}

export function useCoordinationMGMInsights() {
  return useQuery({
    queryKey: ["coordination-mgm-insights"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("User not authenticated");

      const today = new Date().toISOString().split('T')[0];
      const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];

      const insights: CoordinationMGMInsights = {
        disciplina: {
          comerciais_ok_contactos: 0,
          comerciais_ok_fechos: 0,
          kams_ok_fechos: 0,
          total_comerciais: 0,
          total_kams: 0,
          pct_comerciais_contactos: 0,
          pct_comerciais_fechos: 0,
          pct_kams_fechos: 0,
        },
        alertas: {
          users_sem_contactos: [],
          users_sem_fechos: [],
          contactos_sem_followup: [],
          redes_mortas: [],
        },
        conversao: {
          por_loja: [],
        },
        prioridades: {
          pessoas_intervir: [],
          lojas_risco: [],
        },
        rankings: {
          lojas: [],
          pessoas: [],
        },
      };

      // 1. DISCIPLINA DIÁRIA
      
      // Total users ativos - sem filtro de loja
      const comerciaisResult = await (supabase
        .from("profiles")
        .select("user_id")
        .eq("role", "comercial")
        .eq("estado", "ativo") as any);
      const totalComerciais: any[] = comerciaisResult.data || [];
      
      const kamsResult = await (supabase
        .from("profiles")
        .select("user_id")
        .eq("role", "kam")
        .eq("estado", "ativo") as any);
      const totalKAMs: any[] = kamsResult.data || [];

      insights.disciplina.total_comerciais = totalComerciais.length;
      insights.disciplina.total_kams = totalKAMs.length;

      // Comerciais com ≥5 contactos hoje
      const { data: comerciaisContactos } = await supabase
        .from("rede_mgm")
        .select("comercial_id, profiles!rede_mgm_comercial_id_fkey(role)")
        .gte("created_at", today)
        .lte("created_at", today + 'T23:59:59');

      const comerciaisComContactos = new Set(
        comerciaisContactos
          ?.filter((c: any) => c.profiles?.role === 'comercial')
          .map((c: any) => c.comercial_id)
      );

      const comerciaisOkContactos = Array.from(comerciaisComContactos)
        .map(userId => {
          const count = comerciaisContactos?.filter((c: any) => c.comercial_id === userId).length || 0;
          return { userId, count };
        })
        .filter(u => u.count >= 5);

      insights.disciplina.comerciais_ok_contactos = comerciaisOkContactos.length;

      // Comerciais com ≥3 fechos hoje
      const { data: comerciaisFechos } = await supabase
        .from("registos_diarios")
        .select("user_id, contratos_energia, contratos_gas, contratos_solares, profiles!registos_diarios_user_id_fkey(role)")
        .eq("status", "aprovado")
        .gte("data_registo", today)
        .lte("data_registo", today);

      const comerciaisOkFechos = comerciaisFechos
        ?.filter((r: any) => r.profiles?.role === 'comercial')
        .reduce((acc: any, r: any) => {
          const total = (r.contratos_energia || 0) + (r.contratos_gas || 0) + (r.contratos_solares || 0);
          acc[r.user_id] = (acc[r.user_id] || 0) + total;
          return acc;
        }, {});

      insights.disciplina.comerciais_ok_fechos = Object.values(comerciaisOkFechos || {})
        .filter((count: any) => count >= 3).length;

      // KAMs com ≥2 fechos hoje
      const kamsOkFechos = comerciaisFechos
        ?.filter((r: any) => r.profiles?.role === 'kam')
        .reduce((acc: any, r: any) => {
          const total = (r.contratos_energia || 0) + (r.contratos_gas || 0) + (r.contratos_solares || 0);
          acc[r.user_id] = (acc[r.user_id] || 0) + total;
          return acc;
        }, {});

      insights.disciplina.kams_ok_fechos = Object.values(kamsOkFechos || {})
        .filter((count: any) => count >= 2).length;

      insights.disciplina.pct_comerciais_contactos = insights.disciplina.total_comerciais > 0
        ? Math.round((insights.disciplina.comerciais_ok_contactos / insights.disciplina.total_comerciais) * 100)
        : 0;
      
      insights.disciplina.pct_comerciais_fechos = insights.disciplina.total_comerciais > 0
        ? Math.round((insights.disciplina.comerciais_ok_fechos / insights.disciplina.total_comerciais) * 100)
        : 0;

      insights.disciplina.pct_kams_fechos = insights.disciplina.total_kams > 0
        ? Math.round((insights.disciplina.kams_ok_fechos / insights.disciplina.total_kams) * 100)
        : 0;

      // 2. ALERTAS DE AÇÃO IMEDIATA

      // Users sem contactos hoje - sem filtro de loja
      const activeUsersResult = await (supabase
        .from("profiles")
        .select("user_id, nome, role")
        .eq("estado", "ativo")
        .in("role", ["comercial", "kam"]) as any);
      const allActiveUsers: any[] = activeUsersResult.data || [];

      const usersComContactos = new Set(comerciaisContactos?.map((c: any) => c.comercial_id));
      
      insights.alertas.users_sem_contactos = allActiveUsers
        .filter(u => !usersComContactos.has(u.user_id))
        .map(u => ({ user_id: u.user_id, nome: u.nome || 'Sem nome', role: u.role }));

      // Users sem fechos (abaixo da meta)
      const allUsersFechos = comerciaisFechos?.reduce((acc: any, r: any) => {
        const total = (r.contratos_energia || 0) + (r.contratos_gas || 0) + (r.contratos_solares || 0);
        if (!acc[r.user_id]) {
          acc[r.user_id] = { role: r.profiles?.role, total: 0 };
        }
        acc[r.user_id].total += total;
        return acc;
      }, {}) || {};

      insights.alertas.users_sem_fechos = allActiveUsers
        .map(u => {
          const fechos = allUsersFechos[u.user_id]?.total || 0;
          const meta = u.role === 'comercial' ? 3 : 2;
          return { 
            user_id: u.user_id, 
            nome: u.nome || 'Sem nome', 
            role: u.role,
            meta,
            fechos_atual: fechos,
          };
        })
        .filter(u => {
          const fechosAtual = (u as any).fechos_atual || 0;
          return fechosAtual < u.meta;
        })
        .map(u => ({ user_id: u.user_id, nome: u.nome, role: u.role, meta: u.meta }));

      // Contactos sem follow-up >5 dias
      const { data: semFollowup } = await supabase
        .from("rede_mgm")
        .select("comercial_id, profiles!rede_mgm_comercial_id_fkey(nome), created_at")
        .eq("estado", "nao_contactado")
        .lt("created_at", new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString());

      const followupAgrupado = semFollowup?.reduce((acc: any, c: any) => {
        if (!acc[c.comercial_id]) {
          acc[c.comercial_id] = { nome: c.profiles?.nome || 'Sem nome', count: 0 };
        }
        acc[c.comercial_id].count++;
        return acc;
      }, {}) || {};

      insights.alertas.contactos_sem_followup = Object.entries(followupAgrupado)
        .map(([user_id, data]: any) => ({
          user_id,
          nome: data.nome,
          pendentes: data.count,
        }))
        .sort((a, b) => b.pendentes - a.pendentes)
        .slice(0, 10);

      // Redes mortas >30 dias
      const { data: redesMortas } = await supabase
        .from("rede_mgm")
        .select("comercial_id, profiles!rede_mgm_comercial_id_fkey(nome), updated_at")
        .lt("updated_at", new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())
        .neq("estado", "convertido");

      const mortasAgrupado = redesMortas?.reduce((acc: any, c: any) => {
        if (!acc[c.comercial_id]) {
          acc[c.comercial_id] = { nome: c.profiles?.nome || 'Sem nome', count: 0 };
        }
        acc[c.comercial_id].count++;
        return acc;
      }, {}) || {};

      insights.alertas.redes_mortas = Object.entries(mortasAgrupado)
        .map(([user_id, data]: any) => ({
          user_id,
          nome: data.nome,
          redes: data.count,
        }))
        .sort((a, b) => b.redes - a.redes)
        .slice(0, 10);

      // 3. CONVERSÃO & RITMO POR LOJA

      // Get all stores - sem filtro
      const lojasResult = await (supabase
        .from("lojas")
        .select("id, nome") as any);
      const lojas: any[] = lojasResult.data || [];

      // Contactos por loja
      const { data: contactosPorLoja } = await supabase
        .from("rede_mgm")
        .select("comercial_id, profiles!rede_mgm_comercial_id_fkey(loja_id)")
        .gte("created_at", startOfMonth);

      const contactosLoja = contactosPorLoja?.reduce((acc: any, c: any) => {
        const lojaId = c.profiles?.loja_id;
        if (lojaId) {
          acc[lojaId] = (acc[lojaId] || 0) + 1;
        }
        return acc;
      }, {}) || {};

      // Contratos por loja
      const { data: contratosPorLoja } = await supabase
        .from("registos_diarios")
        .select("user_id, contratos_energia, contratos_gas, contratos_solares, profiles!registos_diarios_user_id_fkey(loja_id, role)")
        .eq("status", "aprovado")
        .gte("data_registo", startOfMonth);

      const contratosLoja = contratosPorLoja?.reduce((acc: any, r: any) => {
        const lojaId = r.profiles?.loja_id;
        if (lojaId && r.profiles?.role === 'comercial') {
          const total = (r.contratos_energia || 0) + (r.contratos_gas || 0) + (r.contratos_solares || 0);
          acc[lojaId] = (acc[lojaId] || 0) + total;
        }
        return acc;
      }, {}) || {};

      insights.conversao.por_loja = lojas.map(loja => {
        const contactos = contactosLoja[loja.id] || 0;
        const contratos = contratosLoja[loja.id] || 0;
        const taxa_conversao = contactos > 0 ? Math.round((contratos / contactos) * 100) : 0;
        
        return {
          loja_id: loja.id,
          loja_nome: loja.nome,
          contactos_mes: contactos,
          contratos_mes: contratos,
          taxa_conversao,
          gap_positivo: Math.max(0, 63 - contratos),
          gap_excelente: Math.max(0, 102 - contratos),
        };
      }).sort((a, b) => b.contratos_mes - a.contratos_mes);

      // 4. PRIORIDADES DA SEMANA (IA)

      // Top 5 pessoas para intervir (baixa conversão + pendentes altos)
      const pessoasStats = allActiveUsers.map(u => {
        const contactosUser = comerciaisContactos?.filter((c: any) => c.comercial_id === u.user_id).length || 0;
        const contratosUser = allUsersFechos[u.user_id]?.total || 0;
        const conversao = contactosUser > 0 ? Math.round((contratosUser / contactosUser) * 100) : 0;
        const pendentes = followupAgrupado[u.user_id]?.count || 0;
        
        return {
          user_id: u.user_id,
          nome: u.nome || 'Sem nome',
          conversao,
          pendentes,
          score: (100 - conversao) + pendentes,
        };
      }).sort((a, b) => b.score - a.score);

      insights.prioridades.pessoas_intervir = pessoasStats.slice(0, 5);

      // Top 5 lojas com risco
      insights.prioridades.lojas_risco = insights.conversao.por_loja
        .filter(l => l.contratos_mes < 63)
        .sort((a, b) => b.gap_positivo - a.gap_positivo)
        .slice(0, 5)
        .map(l => ({
          loja_id: l.loja_id,
          loja_nome: l.loja_nome,
          contratos: l.contratos_mes,
          gap: l.gap_positivo,
        }));

      // 5. RANKINGS

      insights.rankings.lojas = insights.conversao.por_loja.map((l, idx) => ({
        loja_id: l.loja_id,
        loja_nome: l.loja_nome,
        contratos: l.contratos_mes,
        posicao: idx + 1,
      }));

      // Ranking pessoas
      const pessoasContratos = allActiveUsers.map(u => ({
        user_id: u.user_id,
        nome: u.nome || 'Sem nome',
        role: u.role,
        contratos: allUsersFechos[u.user_id]?.total || 0,
      })).sort((a, b) => b.contratos - a.contratos);

      insights.rankings.pessoas = pessoasContratos.map((p, idx) => ({
        ...p,
        posicao: idx + 1,
      })).slice(0, 20);

      return insights;
    },
    staleTime: 30000,
  });
}
