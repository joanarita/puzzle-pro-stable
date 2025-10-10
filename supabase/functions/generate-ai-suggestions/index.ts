import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { user_id, role } = await req.json();

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const lovableApiKey = Deno.env.get('LOVABLE_API_KEY')!;

    const supabase = createClient(supabaseUrl, supabaseKey);

    // Buscar dados do utilizador
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    let contextData: any = {};

    if (role === "comercial" || role === "kam") {
      // Buscar contratos do mês
      const { data: contratos } = await supabase
        .from("contratos")
        .select("id, data_registo, origem")
        .eq("user_id", user_id)
        .gte("data_registo", startOfMonth.toISOString());

      // Buscar tarefas pendentes
      const { data: tarefas } = await supabase
        .from("tarefas_comerciais")
        .select("id, titulo, tipo, estado, prazo")
        .eq("comercial_id", user_id)
        .eq("estado", "pendente");

      contextData = {
        contratos_mes: contratos?.length || 0,
        tarefas_pendentes: tarefas?.length || 0,
        tarefas: tarefas || [],
      };
    } else if (role === "coordenacao") {
      // Buscar stats da equipa
      const { data: teamProfiles } = await supabase
        .from("profiles")
        .select("user_id")
        .in("role", ["comercial", "kam"])
        .eq("estado", "ativo");

      const teamIds = teamProfiles?.map(p => p.user_id) || [];
      
      const { data: teamContratos } = await supabase
        .from("contratos")
        .select("user_id")
        .in("user_id", teamIds)
        .gte("data_registo", startOfMonth.toISOString());

      contextData = {
        total_colaboradores: teamIds.length,
        contratos_equipa_mes: teamContratos?.length || 0,
      };
    } else if (role === "direcao") {
      // Buscar KPIs globais
      const { data: allContratos } = await supabase
        .from("contratos")
        .select("id, origem")
        .gte("data_registo", startOfMonth.toISOString());

      contextData = {
        contratos_totais_mes: allContratos?.length || 0,
        b2c_count: allContratos?.filter(c => c.origem !== "direto" && c.origem !== "parceiro").length || 0,
        b2b_count: allContratos?.filter(c => c.origem === "direto" || c.origem === "parceiro").length || 0,
      };
    }

    // Gerar prompt baseado no role
    let systemPrompt = "";
    
    if (role === "comercial") {
      systemPrompt = `És um assistente IA que ajuda comerciais de energia a melhorarem os seus resultados. 
Analisa os dados e sugere próximos objetivos práticos e atingíveis.
Foca em ações concretas como: contactar leads MGM, melhorar conversão, priorizar tarefas urgentes.`;
    } else if (role === "kam") {
      systemPrompt = `És um assistente IA que ajuda KAMs (Key Account Managers) de energia B2B a otimizarem a sua estratégia.
Analisa os dados e sugere ações estratégicas: follow-ups de parceiros, otimização de margens, expansão de portfolio.`;
    } else if (role === "coordenacao") {
      systemPrompt = `És um assistente IA que ajuda coordenadores a gerir equipas comerciais de energia.
Analisa os dados e sugere alertas automáticos sobre colaboradores em risco, missões para motivar equipa, e ações corretivas.`;
    } else if (role === "direcao") {
      systemPrompt = `És um assistente IA que ajuda a direção estratégica a tomar decisões data-driven.
Analisa os dados e faz previsões de ROI, sugere ajustes estratégicos, e identifica oportunidades de crescimento.`;
    }

    const userPrompt = `Contexto do utilizador (${role}):
${JSON.stringify(contextData, null, 2)}

Gera 3-4 sugestões práticas e personalizadas no formato JSON.
Cada sugestão deve ter: tipo, titulo, descricao, prioridade, acao_sugerida.

Tipos válidos: "objetivo" (comercial/kam), "alerta" (coordenacao), "missao" (coordenacao), "previsao" (direcao).
Prioridades: "baixa", "media", "alta".`;

    // Chamar Lovable AI
    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${lovableApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "return_suggestions",
              description: "Retorna sugestões IA formatadas",
              parameters: {
                type: "object",
                properties: {
                  suggestions: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        tipo: { type: "string", enum: ["objetivo", "alerta", "missao", "previsao"] },
                        titulo: { type: "string" },
                        descricao: { type: "string" },
                        prioridade: { type: "string", enum: ["baixa", "media", "alta"] },
                        acao_sugerida: { type: "string" },
                      },
                      required: ["tipo", "titulo", "descricao", "prioridade"],
                    },
                  },
                },
                required: ["suggestions"],
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "return_suggestions" } },
      }),
    });

    if (!aiResponse.ok) {
      console.error("Erro na API Lovable AI:", await aiResponse.text());
      throw new Error("Falha ao gerar sugestões IA");
    }

    const aiData = await aiResponse.json();
    const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];
    
    if (!toolCall) {
      throw new Error("Nenhuma sugestão retornada pela IA");
    }

    const suggestionsData = JSON.parse(toolCall.function.arguments);
    
    // Adicionar IDs únicos
    const suggestions = suggestionsData.suggestions.map((s: any) => ({
      ...s,
      id: crypto.randomUUID(),
    }));

    return new Response(
      JSON.stringify({ suggestions }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Erro em generate-ai-suggestions:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Erro desconhecido" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
