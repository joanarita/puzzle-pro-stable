import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { message, userRole, userId } = await req.json();
    
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    let response = "";
    const lowerMessage = message.toLowerCase();

    // Helper function to add motivational message
    const addMotivation = (text: string, userRole: string): string => {
      const motivations = {
        comercial: ["Bom trabalho, continua assim 🚀", "Cada ação hoje constrói a vitória de amanhã ✨"],
        kam: ["Cada negócio é energia conquistada ⚡", "Ainda tens espaço para crescer, força 💪"],
        coordenacao: ["Cada equipa alinhada é uma vitória para o todo 👥", "Bom trabalho, continua assim 🚀"],
        direcao: ["Onde visão e execução se unem para transformar resultados ✨", "Cada ação hoje constrói a vitória de amanhã ✨"]
      };
      const msgs = motivations[userRole as keyof typeof motivations] || motivations.comercial;
      const motivation = msgs[Math.floor(Math.random() * msgs.length)];
      return `${text}\n\n${motivation}`;
    };

    // COMERCIAL role queries
    if (userRole === "comercial") {
      // Get threshold feedback for smart responses
      const { data: threshold } = await supabase
        .rpc("fn_threshold_feedback", { p_user_id: userId });
      
      const thresholdData = threshold?.[0];
      
      // Contratos este mês com validação de coerência
      if (lowerMessage.includes("quantos contratos") || lowerMessage.includes("produção") || lowerMessage.includes("producao")) {
        const { data: forecast } = await supabase
          .rpc("fn_calcular_previsao_mensal", { p_user_id: userId });
        
        const forecastData = forecast?.[0];
        
        if (!thresholdData || thresholdData.contratos_atuais === 0) {
          response = "Ainda não tens produção registada este mês. Vamos a isso! 🚀\n\nDica: Começa por registar a tua atividade diária para acompanhar o teu progresso.";
        } else {
          const statusMsg = thresholdData.mensagem;
          const ritmo = forecastData?.ritmo || 'abaixo_minimo';
          
          let extraInfo = "";
          if (ritmo === 'abaixo_minimo') {
            extraInfo = `\n\n💡 Dica: Para atingires os 63 contratos (patamar positivo), precisas de acelerar. Atualmente tens ${thresholdData.contratos_atuais} contratos (${thresholdData.percentual_63}% do objetivo mínimo).`;
          } else if (ritmo === 'positivo') {
            extraInfo = `\n\n🎯 Boa! Já passaste o patamar mínimo. Se mantiveres este ritmo, vais fechar ${forecastData.previsao_contratos} contratos este mês.`;
          } else {
            extraInfo = `\n\n🌟 Extraordinário! Estás no patamar de excelência (>102). Continua assim!`;
          }
          
          response = statusMsg + extraInfo;
        }
      }
      // Validação de registo - verificar incoerências
      else if (lowerMessage.includes("validar") || lowerMessage.includes("coerência") || lowerMessage.includes("coerencia") || lowerMessage.includes("correto")) {
        const { data: registoHoje } = await supabase
          .from("registos_diarios")
          .select("*")
          .eq("user_id", userId)
          .eq("data_registo", new Date().toISOString().split('T')[0])
          .maybeSingle();
        
        if (!registoHoje) {
          response = "Ainda não fizeste registo hoje. Preenche o formulário de registo diário primeiro.";
        } else {
          const totalContratos = registoHoje.contratos_energia + registoHoje.contratos_gas + registoHoje.contratos_solares;
          const totalOrigens = registoHoje.origem_direto + registoHoje.origem_mgm + 
                              registoHoje.origem_parceiro_social + registoHoje.origem_parceiro_contrato;
          
          if (totalContratos === totalOrigens) {
            response = `✅ O teu registo está coerente! ${totalContratos} contratos = ${totalOrigens} origens.\n\n` + 
                      `Breakdown:\n• Energia: ${registoHoje.contratos_energia}\n• Gás: ${registoHoje.contratos_gas}\n` +
                      `• Solar: ${registoHoje.contratos_solares}\n\nOrigens:\n• Direto: ${registoHoje.origem_direto}\n` +
                      `• MGM: ${registoHoje.origem_mgm}\n• Parceiro Social: ${registoHoje.origem_parceiro_social}\n` +
                      `• Parceiro Contrato: ${registoHoje.origem_parceiro_contrato}`;
          } else {
            response = `⚠️ ATENÇÃO: Registo incoerente!\n\nTotal contratos: ${totalContratos}\n` +
                      `Total origens: ${totalOrigens}\n\n❌ A diferença é de ${Math.abs(totalContratos - totalOrigens)}.\n\n` +
                      `Corrige antes de submeter para evitar rejeição.`;
          }
        }
      }
      // Resumo da semana
      else if (lowerMessage.includes("resumo") && lowerMessage.includes("semana")) {
        const { data: contratos } = await supabase
          .from("registos_diarios")
          .select("*")
          .eq("user_id", userId);

        const oneWeekAgo = new Date();
        oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
        
        const contratosWeek = contratos?.filter(c => 
          new Date(c.data_registo) >= oneWeekAgo
        ) || [];

        const totalContratos = contratosWeek.reduce((sum, c) => 
          sum + (c.contratos_energia || 0) + (c.contratos_gas || 0) + (c.num_at || 0), 0
        );

        const diasComRegisto = new Set(contratosWeek.map(c => 
          new Date(c.data_registo).toDateString()
        )).size;

        response = contratosWeek.length > 0
          ? addMotivation(`Fechaste ${totalContratos} contratos e registaste em ${diasComRegisto} dias.`, userRole)
          : "Ainda não tens registos suficientes para responder.";
      }
      // Registos falhados
      else if (lowerMessage.includes("falhei") || (lowerMessage.includes("não") && lowerMessage.includes("regist"))) {
        const { data: contratos } = await supabase
          .from("registos_diarios")
          .select("data_registo")
          .eq("user_id", userId);

        const oneWeekAgo = new Date();
        oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
        
        const diasComRegisto = new Set(
          contratos?.filter(c => new Date(c.data_registo) >= oneWeekAgo)
            .map(c => new Date(c.data_registo).toDateString()) || []
        );

        const diasSemRegisto: string[] = [];
        for (let i = 0; i < 7; i++) {
          const dia = new Date();
          dia.setDate(dia.getDate() - i);
          if (dia.getDay() !== 0 && dia.getDay() !== 6) { // Skip weekends
            if (!diasComRegisto.has(dia.toDateString())) {
              diasSemRegisto.push(dia.toLocaleDateString('pt-PT', { day: '2-digit', month: '2-digit' }));
            }
          }
        }

        response = diasSemRegisto.length > 0
          ? `Sim, não registaste nos dias: ${diasSemRegisto.join(', ')}.\n\nLembra-te: consistência é chave 💪`
          : addMotivation("Parabéns! Registaste todos os dias esta semana.", userRole);
      }
      // MGM convertidos
      else if ((lowerMessage.includes("mgm") || lowerMessage.includes("rede")) && lowerMessage.includes("convert")) {
        const { data: mgmContacts } = await supabase
          .from("rede_mgm")
          .select("*")
          .eq("comercial_id", userId);

        const convertidos = mgmContacts?.filter(c => c.estado === "convertido").length || 0;
        const total = mgmContacts?.length || 0;

        response = total > 0
          ? addMotivation(`${convertidos} contactos convertidos de um total de ${total}.`, userRole)
          : "Ainda não tens registos suficientes para responder.";
      }
      // Novos contactos MGM
      else if ((lowerMessage.includes("mgm") || lowerMessage.includes("rede")) && (lowerMessage.includes("novo") || lowerMessage.includes("adicion"))) {
        const { data: mgmContacts } = await supabase
          .from("rede_mgm")
          .select("*")
          .eq("comercial_id", userId);

        const oneWeekAgo = new Date();
        oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
        
        const novos = mgmContacts?.filter(c => 
          new Date(c.created_at) >= oneWeekAgo
        ).length || 0;

        response = addMotivation(`${novos} novos contactos MGM esta semana.`, userRole);
      }
      // Peças Puzzle
      else if (lowerMessage.includes("peça") || lowerMessage.includes("puzzle")) {
        const { data: gamification } = await supabase
          .from("user_gamification_stats")
          .select("*")
          .eq("user_id", userId)
          .single();

        const pecas = gamification?.puzzle_pieces_unlocked || 0;
        
        response = addMotivation(`Já desbloqueaste ${pecas} peças do Puzzle Mágico.`, userRole);
      }
      // Posição no ranking
      else if (lowerMessage.includes("posição") || lowerMessage.includes("lugar") || lowerMessage.includes("ranking")) {
        const { data: rankingLoja } = await supabase
          .rpc("fn_ranking", { p_user_id: userId, p_nivel: 'loja' });
        
        const { data: rankingGlobal } = await supabase
          .rpc("fn_ranking", { p_user_id: userId, p_nivel: 'global' });
        
        const lojaData = rankingLoja?.[0];
        const globalData = rankingGlobal?.[0];
        
        if (lojaData && globalData) {
          response = `📊 Rankings:\n\n` +
                    `🏪 Loja: ${lojaData.posicao}º de ${lojaData.total_posicoes} (percentil ${lojaData.percentil}%)\n` +
                    `🌍 Global: ${globalData.posicao}º de ${globalData.total_posicoes} (percentil ${globalData.percentil}%)\n\n` +
                    (lojaData.posicao <= 3 ? "🏆 Posição de pódio! Excelente!" : "💪 Continua a subir!");
        } else {
          response = "Ainda não tens registos suficientes para calcular ranking.";
        }
      }
      // Previsão detalhada
      else if (lowerMessage.includes("previsão") || lowerMessage.includes("previsao") || lowerMessage.includes("meta")) {
        const { data: forecast } = await supabase
          .rpc("fn_calcular_previsao_mensal", { p_user_id: userId });
        
        const forecastData = forecast?.[0];
        
        if (!forecastData || forecastData.dias_registados === 0) {
          response = "Ainda não tens dias registados este mês para fazer previsão.\n\n💡 Regista pelo menos 3 dias para ter uma previsão confiável.";
        } else {
          response = `📈 Previsão do Mês:\n\n` +
                    `• Previsão final: ${forecastData.previsao_contratos} contratos\n` +
                    `• Média diária: ${Math.round(forecastData.media_diaria * 10) / 10} contratos\n` +
                    `• Dias registados: ${forecastData.dias_registados}\n` +
                    `• Dias restantes: ${forecastData.dias_restantes}\n\n` +
                    `Ritmo atual: ${forecastData.ritmo === 'excelente' ? '🌟 Excelente (>102)' : 
                                   forecastData.ritmo === 'positivo' ? '✅ Positivo (63-102)' : 
                                   '⚠️ Abaixo do mínimo (<63)'}`;
        }
      }
      else {
        response = "Posso ajudar-te com:\n\n• Quantos contratos tenho este mês?\n• Validar o meu registo de hoje\n• Qual é a minha previsão para o fim do mês?\n• Qual a minha posição no ranking?\n• Resumo rápido da minha semana\n• Falhei algum registo esta semana?\n• Quantos contactos MGM converteram?\n\n💡 Podes perguntar de forma natural!";
      }
    }

    // KAM role queries
    else if (userRole === "kam") {
      // Produção B2C (substituições + MGM)
      if (lowerMessage.includes("b2c") || lowerMessage.includes("produção b2c") || lowerMessage.includes("producao b2c")) {
        const { data: threshold } = await supabase
          .rpc("fn_threshold_feedback", { p_user_id: userId });
        
        const { data: viewData } = await supabase
          .from("view_registos_kam")
          .select("*")
          .eq("kam_id", userId)
          .eq("mes", new Date().toISOString().slice(0, 7) + '-01')
          .maybeSingle();
        
        const thresholdData = threshold?.[0];
        
        if (!thresholdData || thresholdData.contratos_atuais === 0) {
          response = "Ainda não tens produção B2C registada este mês.\n\n💡 Como KAM, podes registar contratos via substituições em lojas ou MGM própria.";
        } else {
          response = `📊 Produção B2C Este Mês:\n\n` +
                    `• Total: ${thresholdData.contratos_atuais} contratos\n` +
                    `• Contratos próprios: ${viewData?.contratos_proprios || 0}\n` +
                    `• Substituições: ${viewData?.contratos_substituicao || 0}\n` +
                    `• MGM: ${viewData?.contratos_mgm || 0}\n\n` +
                    thresholdData.mensagem;
        }
      }
      // Leads B2B em aberto
      else if (lowerMessage.includes("lead") && lowerMessage.includes("aberto")) {
        const { data: leads } = await supabase
          .from("b2b_parceiros")
          .select("*")
          .eq("owner_kam_id", userId);

        const emAberto = leads?.filter(l => 
          l.estado === "prospeccao" || l.estado === "proposta"
        ) || [];

        const totalKwh = emAberto.reduce((sum, l) => 
          sum + (l.potencial_estimado_kwh || 0), 0
        );

        response = emAberto.length > 0
          ? addMotivation(`Tens ${emAberto.length} leads B2B em aberto, somando ${totalKwh.toLocaleString('pt-PT')} kWh.`, userRole)
          : "Ainda não tens registos suficientes para responder.";
      }
      // Contratos B2B fechados
      else if (lowerMessage.includes("b2b") && lowerMessage.includes("fechei")) {
        const { data: contratos } = await supabase
          .from("b2b_contratos")
          .select("*")
          .eq("id_kam", userId)
          .eq("estado", "ganho");

        const thisMonth = new Date();
        thisMonth.setDate(1);
        
        const contratosThisMonth = contratos?.filter(c => 
          c.closed_at && new Date(c.closed_at) >= thisMonth
        ) || [];

        const totalKwh = contratosThisMonth.reduce((sum, c) => 
          sum + (c.cma_kwh || 0), 0
        );

        response = contratosThisMonth.length > 0
          ? addMotivation(`Fechaste ${contratosThisMonth.length} contratos, equivalentes a ${totalKwh.toLocaleString('pt-PT')} kWh.`, userRole)
          : "Ainda não tens registos suficientes para responder.";
      }
      // Pipeline total
      else if (lowerMessage.includes("pipeline")) {
        const { data: leads } = await supabase
          .from("b2b_parceiros")
          .select("*")
          .eq("owner_kam_id", userId);

        const emAberto = leads?.filter(l => 
          l.estado === "prospeccao" || l.estado === "proposta"
        ) || [];

        const totalKwh = emAberto.reduce((sum, l) => 
          sum + (l.potencial_estimado_kwh || 0), 0
        );

        response = addMotivation(`O pipeline soma ${totalKwh.toLocaleString('pt-PT')} kWh em ${emAberto.length} leads.`, userRole);
      }
      // Comissões potenciais
      else if (lowerMessage.includes("receber") || lowerMessage.includes("comiss")) {
        const { data: leads } = await supabase
          .from("b2b_parceiros")
          .select("*")
          .eq("owner_kam_id", userId);

        const emAberto = leads?.filter(l => 
          l.estado === "prospeccao" || l.estado === "proposta"
        ) || [];

        const totalKwh = emAberto.reduce((sum, l) => 
          sum + (l.potencial_estimado_kwh || 0), 0
        );

        // Estimativa simplificada: 0.12€ * kWh * 0.15 (comissão média)
        const comissaoEstimada = (totalKwh * 0.12 * 0.15).toFixed(0);

        response = addMotivation(`Receberias cerca de ${comissaoEstimada}€ em comissões sobre ${totalKwh.toLocaleString('pt-PT')} kWh.`, userRole);
      }
      // Contratos B2C
      else if (lowerMessage.includes("b2c") || (lowerMessage.includes("contrato") && lowerMessage.includes("direto"))) {
        const { data: stores } = await supabase
          .from("lojas")
          .select("id")
          .eq("kam_id", userId);

        const storeIds = stores?.map(s => s.id) || [];

        // Get comerciais from these stores
        const { data: profiles } = await supabase
          .from("profiles")
          .select("user_id")
          .in("loja_id", storeIds);

        const userIds = profiles?.map(p => p.user_id) || [];

        const { data: contratos } = await supabase
          .from("registos_diarios")
          .select("*")
          .in("user_id", userIds);

        const thisMonth = new Date();
        thisMonth.setDate(1);
        
        const contratosThisMonth = contratos?.filter(c => 
          new Date(c.data_registo) >= thisMonth
        ) || [];

        const totalContratos = contratosThisMonth.reduce((sum, c) => 
          sum + (c.contratos_energia || 0) + (c.contratos_gas || 0) + (c.num_at || 0), 0
        );

        response = addMotivation(`${totalContratos} contratos diretos este mês.`, userRole);
      }
      // MGM do cluster
      else if (lowerMessage.includes("mgm") || lowerMessage.includes("rede")) {
        const { data: stores } = await supabase
          .from("lojas")
          .select("id")
          .eq("kam_id", userId);

        const storeIds = stores?.map(s => s.id) || [];

        // Get comerciais from these stores
        const { data: profiles } = await supabase
          .from("profiles")
          .select("user_id")
          .in("loja_id", storeIds);

        const userIds = profiles?.map(p => p.user_id) || [];

        const { data: mgmContacts } = await supabase
          .from("rede_mgm")
          .select("*")
          .in("comercial_id", userIds);

        const total = mgmContacts?.length || 0;
        const convertidos = mgmContacts?.filter(c => c.estado === "convertido").length || 0;

        response = addMotivation(`${total} contactos, ${convertidos} conversões no cluster.`, userRole);
      }
      // Puzzle
      else if (lowerMessage.includes("puzzle") || lowerMessage.includes("peça")) {
        const { data: gamification } = await supabase
          .from("user_gamification_stats")
          .select("*")
          .eq("user_id", userId)
          .single();

        const pecas = gamification?.puzzle_pieces_unlocked || 0;
        
        response = addMotivation(`${pecas} peças desbloqueadas no Puzzle Mágico.`, userRole);
      }
      // Validação de registo B2C
      else if (lowerMessage.includes("validar") || lowerMessage.includes("coerência") || lowerMessage.includes("coerencia")) {
        const { data: registoHoje } = await supabase
          .from("registos_diarios")
          .select("*")
          .eq("user_id", userId)
          .eq("data_registo", new Date().toISOString().split('T')[0])
          .maybeSingle();
        
        if (!registoHoje) {
          response = "Ainda não fizeste registo B2C hoje.";
        } else {
          const totalContratos = registoHoje.contratos_energia + registoHoje.contratos_gas + registoHoje.contratos_solares;
          const totalOrigens = registoHoje.origem_direto + registoHoje.origem_mgm + 
                              registoHoje.origem_parceiro_social + registoHoje.origem_parceiro_contrato;
          
          const substituicao = registoHoje.substituicao_ativa ? " (em substituição)" : "";
          
          if (totalContratos === totalOrigens) {
            response = `✅ Registo coerente${substituicao}! ${totalContratos} contratos = ${totalOrigens} origens.`;
          } else {
            response = `⚠️ Registo incoerente${substituicao}!\n\nContratos: ${totalContratos} | Origens: ${totalOrigens}\n` +
                      `Diferença: ${Math.abs(totalContratos - totalOrigens)}. Corrige antes de submeter.`;
          }
        }
      }
      // Previsão B2C
      else if (lowerMessage.includes("previsão b2c") || lowerMessage.includes("previsao b2c") || lowerMessage.includes("meta b2c")) {
        const { data: forecast } = await supabase
          .rpc("fn_calcular_previsao_mensal", { p_user_id: userId });
        
        const forecastData = forecast?.[0];
        
        if (!forecastData || forecastData.dias_registados === 0) {
          response = "Ainda não tens dias B2C registados este mês.";
        } else {
          response = `📈 Previsão B2C:\n\n` +
                    `• Previsão: ${forecastData.previsao_contratos} contratos\n` +
                    `• Média: ${Math.round(forecastData.media_diaria * 10) / 10}/dia\n` +
                    `• Dias registados: ${forecastData.dias_registados}\n` +
                    `• Ritmo: ${forecastData.ritmo === 'excelente' ? '🌟 Excelente' : 
                               forecastData.ritmo === 'positivo' ? '✅ Positivo' : '⚠️ Abaixo mínimo'}`;
        }
      }
      // Ranking KAM
      else if (lowerMessage.includes("ranking") || lowerMessage.includes("posição") || lowerMessage.includes("posicao")) {
        const { data: ranking } = await supabase
          .rpc("fn_ranking", { p_user_id: userId, p_nivel: 'global' });
        
        const rankingData = ranking?.[0];
        
        if (rankingData) {
          response = `📊 Ranking Global KAM:\n\n` +
                    `• Posição: ${rankingData.posicao}º de ${rankingData.total_posicoes}\n` +
                    `• Percentil: ${rankingData.percentil}%\n\n` +
                    (rankingData.posicao <= 3 ? "🏆 Top 3! Excelente trabalho!" : "💪 Continua a subir!");
        } else {
          response = "Ainda não tens registos suficientes para calcular ranking.";
        }
      }
      else {
        response = "Posso ajudar-te com:\n\n🔷 B2C:\n• Qual a minha produção B2C?\n• Validar registo B2C de hoje\n• Previsão B2C do mês\n• Ranking global KAM\n\n🔶 B2B:\n• Quantos leads B2B tenho?\n• Pipeline B2B total\n• Quanto vou receber em comissões?\n\n💡 Podes perguntar de forma natural!";
      }
    }

    // COORDENACAO role queries
    else if (userRole === "coordenacao") {
      // Registos pendentes de validação
      if (lowerMessage.includes("pendente") || lowerMessage.includes("validar") || lowerMessage.includes("aprovar")) {
        const { data: registosPendentes } = await supabase
          .from("registos_diarios")
          .select("*, profiles!inner(nome)")
          .eq("status", "pendente")
          .gte("data_registo", new Date(new Date().setDate(1)).toISOString().split('T')[0])
          .order("data_registo", { ascending: true });
        
        if (!registosPendentes || registosPendentes.length === 0) {
          response = "✅ Não tens registos pendentes de validação. Bom trabalho!";
        } else {
          const incoerentes = registosPendentes.filter(r => {
            const totalContratos = r.contratos_energia + r.contratos_gas + r.contratos_solares;
            const totalOrigens = r.origem_direto + r.origem_mgm + r.origem_parceiro_social + r.origem_parceiro_contrato;
            return totalContratos !== totalOrigens;
          });
          
          response = `📋 Registos Pendentes: ${registosPendentes.length}\n\n` +
                    `⚠️ Incoerentes: ${incoerentes.length}\n\n` +
                    (incoerentes.length > 0 
                      ? `Regista com incoerências:\n${incoerentes.slice(0, 3).map(r => 
                          `• ${r.profiles.nome} (${r.data_registo}): ${r.contratos_energia + r.contratos_gas + r.contratos_solares} ≠ ${r.origem_direto + r.origem_mgm + r.origem_parceiro_social + r.origem_parceiro_contrato}`
                        ).join('\n')}`
                      : "✅ Todos os registos pendentes estão coerentes.");
        }
      }
      // Performance por loja
      else if (lowerMessage.includes("loja") && (lowerMessage.includes("melhor") || lowerMessage.includes("performance"))) {
        const { data: lojaStats } = await supabase
          .from("view_registos_coord")
          .select("*")
          .eq("mes", new Date().toISOString().slice(0, 7) + '-01')
          .order("total_contratos", { ascending: false })
          .limit(5);
        
        if (!lojaStats || lojaStats.length === 0) {
          response = "Ainda não há dados suficientes de lojas este mês.";
        } else {
          response = `🏪 Top 5 Lojas Este Mês:\n\n` +
                    lojaStats.map((l, i) => 
                      `${i + 1}. ${l.loja_nome || 'N/A'}: ${l.total_contratos} contratos (${l.registos_aprovados}✅ ${l.registos_pendentes}⏳)`
                    ).join('\n') + 
                    `\n\n💡 ${lojaStats[0]?.loja_nome} está no topo com ${lojaStats[0]?.total_contratos} contratos.`;
        }
      }
      // Comerciais sem registo
      else if (lowerMessage.includes("sem registo") || lowerMessage.includes("dias") && lowerMessage.includes("falta")) {
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, nome, user_id")
          .eq("role", "comercial")
          .eq("estado", "ativo");

        const comerciaisSemRegisto: Array<{nome: string, dias: number}> = [];

        for (const profile of profiles || []) {
          const { data: ultimoRegisto } = await supabase
            .from("registos_diarios")
            .select("data_registo")
            .eq("user_id", profile.user_id)
            .order("data_registo", { ascending: false })
            .limit(1)
            .single();

          if (ultimoRegisto) {
            const dias = Math.floor((Date.now() - new Date(ultimoRegisto.data_registo).getTime()) / (1000 * 60 * 60 * 24));
            if (dias > 0) {
              comerciaisSemRegisto.push({ nome: profile.nome, dias });
            }
          } else {
            comerciaisSemRegisto.push({ nome: profile.nome, dias: 999 });
          }
        }

        comerciaisSemRegisto.sort((a, b) => b.dias - a.dias);
        const top3 = comerciaisSemRegisto.slice(0, 3);

        response = top3.length > 0
          ? addMotivation(top3.map(c => `${c.nome} (${c.dias} dias)`).join(', ') + '.', userRole)
          : addMotivation("Todos os comerciais estão a registar diariamente!", userRole);
      }
      // Contratos totais
      else if (lowerMessage.includes("contrato") && (lowerMessage.includes("total") || lowerMessage.includes("mês"))) {
        const { data: contratos } = await supabase
          .from("registos_diarios")
          .select("*");

        const thisMonth = new Date();
        thisMonth.setDate(1);
        
        const contratosThisMonth = contratos?.filter(c => 
          new Date(c.data_registo) >= thisMonth
        ) || [];

        const totalContratos = contratosThisMonth.reduce((sum, c) => 
          sum + (c.contratos_energia || 0) + (c.contratos_gas || 0) + (c.num_at || 0), 0
        );

        response = addMotivation(`${totalContratos} contratos diretos totais este mês.`, userRole);
      }
      // Resumo MGM
      else if (lowerMessage.includes("mgm") || lowerMessage.includes("rede")) {
        const { data: mgmContacts } = await supabase
          .from("rede_mgm")
          .select("*");

        const total = mgmContacts?.length || 0;
        const convertidos = mgmContacts?.filter(c => c.estado === "convertido").length || 0;

        response = addMotivation(`${total} contactos criados, ${convertidos} convertidos.`, userRole);
      }
      // Pipeline B2B global
      else if (lowerMessage.includes("b2b") && lowerMessage.includes("pipeline")) {
        const { data: leads } = await supabase
          .from("b2b_parceiros")
          .select("*");

        const emAberto = leads?.filter(l => 
          l.estado === "prospeccao" || l.estado === "proposta"
        ) || [];

        const totalKwh = emAberto.reduce((sum, l) => 
          sum + (l.potencial_estimado_kwh || 0), 0
        );

        response = addMotivation(`A rede tem ${emAberto.length} leads abertas, equivalentes a ${totalKwh.toLocaleString('pt-PT')} kWh.`, userRole);
      }
      // kWh fechados
      else if (lowerMessage.includes("kwh") && lowerMessage.includes("fechado")) {
        const { data: contratos } = await supabase
          .from("b2b_contratos")
          .select("*")
          .eq("estado", "ganho");

        const thisMonth = new Date();
        thisMonth.setDate(1);
        
        const contratosThisMonth = contratos?.filter(c => 
          c.closed_at && new Date(c.closed_at) >= thisMonth
        ) || [];

        const totalKwh = contratosThisMonth.reduce((sum, c) => 
          sum + (c.cma_kwh || 0), 0
        );

        response = addMotivation(`${totalKwh.toLocaleString('pt-PT')} kWh em contratos B2B este mês.`, userRole);
      }
      // Top 5 comerciais
      else if (lowerMessage.includes("melhor") || lowerMessage.includes("top") || lowerMessage.includes("ranking")) {
        const { data: allStats } = await supabase
          .from("user_gamification_stats")
          .select("user_id, total_points, profiles!inner(nome)")
          .order("total_points", { ascending: false })
          .limit(5);

        const top5 = allStats?.map((s: any) => s.profiles.nome) || [];

        response = top5.length > 0
          ? addMotivation(top5.join(', ') + '.', userRole)
          : "Ainda não tens registos suficientes para responder.";
      }
      else {
        response = "Posso ajudar-te com:\n\n• Quais os 3 comerciais com mais dias sem registo?\n• Quantos contratos diretos foram registados este mês?\n• Resumo da rede MGM?\n• Resumo global do pipeline B2B?\n• Quantos kWh já foram fechados este mês?\n• Quem são os 5 melhores comerciais?";
      }
    }

    // DIRECAO role queries
    else if (userRole === "direcao") {
      // B2C trimestral
      if (lowerMessage.includes("b2c") && (lowerMessage.includes("trimestre") || lowerMessage.includes("resumo"))) {
        const { data: contratos } = await supabase
          .from("registos_diarios")
          .select("*");

        const threeMonthsAgo = new Date();
        threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
        
        const contratosQuarter = contratos?.filter(c => 
          new Date(c.data_registo) >= threeMonthsAgo
        ) || [];

        const totalContratos = contratosQuarter.reduce((sum, c) => 
          sum + (c.contratos_energia || 0) + (c.contratos_gas || 0) + (c.num_at || 0), 0
        );

        response = addMotivation(`${totalContratos} contratos diretos totais este trimestre.`, userRole);
      }
      // Impacto MGM
      else if (lowerMessage.includes("mgm") && lowerMessage.includes("impacto")) {
        const { data: mgmContratos } = await supabase
          .from("registos_diarios")
          .select("*")
          .eq("origem", "mgm");

        const { data: allContratos } = await supabase
          .from("registos_diarios")
          .select("*");

        const totalMGM = mgmContratos?.reduce((sum, c) => 
          sum + (c.contratos_energia || 0) + (c.contratos_gas || 0) + (c.num_at || 0), 0
        ) || 0;

        const totalGeral = allContratos?.reduce((sum, c) => 
          sum + (c.contratos_energia || 0) + (c.contratos_gas || 0) + (c.num_at || 0), 0
        ) || 1;

        const percentagem = ((totalMGM / totalGeral) * 100).toFixed(1);

        response = addMotivation(`${totalMGM} contratos via MGM, ${percentagem}% do total.`, userRole);
      }
      // B2B trimestral
      else if (lowerMessage.includes("b2b") && lowerMessage.includes("trimestre")) {
        const { data: contratos } = await supabase
          .from("b2b_contratos")
          .select("*")
          .eq("estado", "ganho");

        const threeMonthsAgo = new Date();
        threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
        
        const contratosQuarter = contratos?.filter(c => 
          c.closed_at && new Date(c.closed_at) >= threeMonthsAgo
        ) || [];

        const totalKwh = contratosQuarter.reduce((sum, c) => 
          sum + (c.cma_kwh || 0), 0
        );

        const totalComissao = contratosQuarter.reduce((sum, c) => 
          sum + (c.comissao_calculada || 0), 0
        );

        response = addMotivation(`${totalKwh.toLocaleString('pt-PT')} kWh fechados, comissões previstas de ${totalComissao.toFixed(0)}€.`, userRole);
      }
      // Impacto B2B
      else if (lowerMessage.includes("b2b") && lowerMessage.includes("impacto")) {
        const { data: contratos } = await supabase
          .from("b2b_contratos")
          .select("*")
          .eq("estado", "ganho");

        const totalKwh = contratos?.reduce((sum, c) => 
          sum + (c.cma_kwh || 0), 0
        ) || 0;

        // Meta fictícia de 1 milhão kWh por trimestre
        const metaKwh = 1000000;
        const percentagem = ((totalKwh / metaKwh) * 100).toFixed(1);

        response = addMotivation(`${totalKwh.toLocaleString('pt-PT')} kWh angariados, ${percentagem}% da meta.`, userRole);
      }
      // Puzzle global
      else if (lowerMessage.includes("puzzle")) {
        const { data: allStats } = await supabase
          .from("user_gamification_stats")
          .select("puzzle_pieces_unlocked, profiles!inner(nome, loja_id)");

        const mediaComplecao = allStats && allStats.length > 0
          ? (allStats.reduce((sum, s) => sum + (s.puzzle_pieces_unlocked || 0), 0) / allStats.length / 4 * 100).toFixed(0)
          : 0;

        const melhorLoja = allStats?.sort((a, b) => 
          (b.puzzle_pieces_unlocked || 0) - (a.puzzle_pieces_unlocked || 0)
        )[0];

        response = melhorLoja
          ? addMotivation(`As lojas completaram em média ${mediaComplecao}%. Melhor loja: ${(melhorLoja as any).profiles.nome}.`, userRole)
          : "Ainda não tens registos suficientes para responder.";
      }
      else {
        response = "Posso ajudar-te com:\n\n• Resumo global B2C deste trimestre?\n• Qual o impacto do MGM?\n• Resumo B2B do trimestre?\n• Qual foi o impacto do B2B?\n• Resumo global do Puzzle?";
      }
    }
    
    else {
      response = "Desculpa, não entendi a tua pergunta. Tenta reformular ou pergunta-me algo específico sobre os teus dados!";
    }

    return new Response(
      JSON.stringify({ response }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error in puzzle-assistant:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
    );
  }
});
