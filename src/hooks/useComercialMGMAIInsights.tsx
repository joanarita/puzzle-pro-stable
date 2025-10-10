import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export interface MGMDailyStats {
  contacts_today: number;
  is_valid_day: boolean;
  missing_days_count: number;
}

export interface MGMConversionStats {
  contacts_month: number;
  contracts_month: number;
  conversion_rate: number;
  classification: 'abaixo_meta' | 'positivo' | 'excelente';
  contacts_needed_per_day: number;
  days_remaining: number;
}

export interface MGMDeadNetworks {
  count: number;
  contacts: Array<{
    id: string;
    nome: string;
    days_inactive: number;
  }>;
}

export interface MGMPendingFollowups {
  count: number;
  contacts: Array<{
    id: string;
    nome: string;
    estado: string;
  }>;
}

export interface MGMRecommendation {
  type: 'critical' | 'warning' | 'info';
  message: string;
  action?: string;
}

export interface ComercialMGMAIInsights {
  daily_stats: MGMDailyStats;
  conversion_stats: MGMConversionStats;
  dead_networks: MGMDeadNetworks;
  pending_followups: MGMPendingFollowups;
  recommendations: MGMRecommendation[];
  last_updated: string;
}

export const useComercialMGMAIInsights = () => {
  const { profile } = useAuth();

  return useQuery({
    queryKey: ['comercial-mgm-ai-insights', profile?.user_id],
    queryFn: async (): Promise<ComercialMGMAIInsights> => {
      if (!profile?.user_id) throw new Error('User not authenticated');

      // 1. Daily Contact Registration Check
      const today = new Date().toISOString().split('T')[0];
      const { count: contactsToday } = await supabase
        .from('rede_mgm')
        .select('*', { count: 'exact', head: true })
        .eq('comercial_id', profile.user_id)
        .gte('created_at', `${today}T00:00:00`)
        .lte('created_at', `${today}T23:59:59`);

      // Calculate missing days (working days only)
      const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
      const today_date = new Date();
      const { data: contactDates } = await supabase
        .from('rede_mgm')
        .select('created_at')
        .eq('comercial_id', profile.user_id)
        .gte('created_at', startOfMonth.toISOString());

      const datesWithContacts = new Set(
        (contactDates || []).map(c => new Date(c.created_at).toISOString().split('T')[0])
      );

      let workingDays = 0;
      let missingDays = 0;
      for (let d = new Date(startOfMonth); d <= today_date; d.setDate(d.getDate() + 1)) {
        const dayOfWeek = d.getDay();
        if (dayOfWeek !== 0 && dayOfWeek !== 6) { // Not weekend
          workingDays++;
          const dateStr = d.toISOString().split('T')[0];
          if (!datesWithContacts.has(dateStr)) {
            missingDays++;
          }
        }
      }

      // 2. Conversion Stats
      const startOfMonthStr = startOfMonth.toISOString();
      const { count: contactsMonth } = await supabase
        .from('rede_mgm')
        .select('*', { count: 'exact', head: true })
        .eq('comercial_id', profile.user_id)
        .gte('created_at', startOfMonthStr);

      const { data: registos } = await supabase
        .from('registos_diarios')
        .select('contratos_energia, contratos_gas, contratos_solares')
        .eq('user_id', profile.user_id)
        .eq('status', 'validado')
        .gte('data_registo', startOfMonthStr.split('T')[0]);

      const contractsMonth = (registos || []).reduce(
        (sum, r) => sum + ((r as any).contratos_energia || 0) + ((r as any).contratos_gas || 0) + 
                    ((r as any).contratos_solares || 0),
        0
      );

      const conversionRate = contactsMonth > 0 ? (contractsMonth / contactsMonth) * 100 : 0;
      
      let classification: 'abaixo_meta' | 'positivo' | 'excelente';
      if (contractsMonth < 63) {
        classification = 'abaixo_meta';
      } else if (contractsMonth >= 63 && contractsMonth <= 102) {
        classification = 'positivo';
      } else {
        classification = 'excelente';
      }

      const daysInMonth = new Date(today_date.getFullYear(), today_date.getMonth() + 1, 0).getDate();
      const daysRemaining = daysInMonth - today_date.getDate();
      const contractsNeeded = Math.max(0, 63 - contractsMonth);
      const contactsNeededPerDay = daysRemaining > 0 && contractsNeeded > 0 
        ? Math.ceil(contractsNeeded / (conversionRate / 100) / daysRemaining) 
        : 0;

      // 3. Dead Networks (contacts without action for +30 days)
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      const { data: deadContacts } = await supabase
        .from('rede_mgm')
        .select('id, nome, updated_at')
        .eq('comercial_id', profile.user_id)
        .lt('updated_at', thirtyDaysAgo.toISOString())
        .in('estado', ['nao_contactado', 'em_contacto']);

      const deadNetworks = {
        count: deadContacts?.length || 0,
        contacts: (deadContacts || []).map(c => ({
          id: c.id,
          nome: c.nome,
          days_inactive: Math.floor((Date.now() - new Date(c.updated_at).getTime()) / (1000 * 60 * 60 * 24))
        })).slice(0, 5) // Top 5
      };

      // 4. Pending Follow-ups
      const { data: pendingContacts } = await supabase
        .from('rede_mgm')
        .select('id, nome, estado')
        .eq('comercial_id', profile.user_id)
        .in('estado', ['nao_contactado', 'em_contacto'])
        .gte('created_at', startOfMonthStr);

      const pendingFollowups = {
        count: pendingContacts?.length || 0,
        contacts: (pendingContacts || []).slice(0, 5)
      };

      // 5. Generate Recommendations
      const recommendations: MGMRecommendation[] = [];

      // Daily discipline
      if (contactsToday === 0) {
        recommendations.push({
          type: 'critical',
          message: '⚠️ Ainda não registaste contactos hoje.',
          action: 'Sem contactos, não há contratos. Adiciona pelo menos 1 contacto hoje.'
        });
      }

      // Missing days discipline
      if (missingDays > 3) {
        recommendations.push({
          type: 'warning',
          message: `Tens ${missingDays} dias sem registo de contactos este mês.`,
          action: 'Mantém a disciplina diária para melhores resultados.'
        });
      }

      // Conversion and goal tracking
      if (classification === 'abaixo_meta') {
        recommendations.push({
          type: 'critical',
          message: `Tens ${contractsMonth} contratos aprovados. Faltam ${63 - contractsMonth} para atingir o mínimo (63).`,
          action: daysRemaining > 0 && contactsNeededPerDay > 0
            ? `Precisas de ~${contactsNeededPerDay} contactos/dia para chegar à meta.`
            : 'Intensifica os esforços para recuperar.'
        });
      } else if (classification === 'positivo') {
        recommendations.push({
          type: 'info',
          message: `Estás em positivo (${contractsMonth} contratos)! 🎯`,
          action: `Faltam ${103 - contractsMonth} contratos para excelência (103+).`
        });
      } else {
        recommendations.push({
          type: 'info',
          message: `Parabéns! Estás em excelência (${contractsMonth} contratos)! 🌟`,
          action: 'Mantém o ritmo e continua a expandir a tua rede.'
        });
      }

      // Dead networks alert
      if (deadNetworks.count > 0) {
        recommendations.push({
          type: 'warning',
          message: `Tens ${deadNetworks.count} contactos sem ação há +30 dias.`,
          action: 'Reativa estes contactos para aumentar conversões.'
        });
      }

      // Pending follow-ups
      if (pendingFollowups.count > 5) {
        recommendations.push({
          type: 'warning',
          message: `Tens ${pendingFollowups.count} contactos pendentes de follow-up.`,
          action: 'Agenda chamadas esta semana para validar estes contactos.'
        });
      }

      // Conversion rate feedback
      if (conversionRate < 10 && contactsMonth > 10) {
        recommendations.push({
          type: 'warning',
          message: `A tua taxa de conversão está em ${conversionRate.toFixed(1)}%.`,
          action: 'Foca em qualidade dos contactos e follow-up mais eficaz.'
        });
      }

      return {
        daily_stats: {
          contacts_today: contactsToday || 0,
          is_valid_day: (contactsToday || 0) >= 1,
          missing_days_count: missingDays
        },
        conversion_stats: {
          contacts_month: contactsMonth || 0,
          contracts_month: contractsMonth,
          conversion_rate: conversionRate,
          classification,
          contacts_needed_per_day: contactsNeededPerDay,
          days_remaining: daysRemaining
        },
        dead_networks: deadNetworks,
        pending_followups: pendingFollowups,
        recommendations,
        last_updated: new Date().toISOString()
      };
    },
    enabled: !!profile?.user_id,
    refetchInterval: 60000, // Refresh every minute
  });
};
