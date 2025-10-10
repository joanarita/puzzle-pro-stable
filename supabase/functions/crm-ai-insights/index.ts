import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.58.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface InsightRequest {
  type: 'pipeline_analysis' | 'recommendations' | 'patterns' | 'top_priorities' | 'strategic_suggestions' | 'sales_arguments' | 'prospect_generation';
  kam_id?: string;
  timeframe?: number; // days
  sector?: string; // for prospect generation
  region?: string; // for prospect generation
  meeting_context?: { // for sales arguments
    client_name?: string;
    client_sector?: string;
    meeting_type?: string;
  };
}

interface PipelineData {
  partners: any[];
  directDeals: any[];
  activities: any[];
  lossReasons: any[];
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const { type, kam_id, timeframe = 30, sector, region, meeting_context }: InsightRequest = await req.json();
    console.log('AI Insights request:', { type, kam_id, timeframe, sector, region, meeting_context });

    // Get pipeline data based on user role and filters
    const pipelineData = await getPipelineData(supabaseClient, kam_id, timeframe);
    
    // Handle special cases for new AI functionality
    if (type === 'strategic_suggestions') {
      await processStrategicSuggestions(supabaseClient, kam_id);
    }
    
    // Generate AI insights based on request type
    const insights = await generateAIInsights(type, pipelineData, kam_id, { sector, region, meeting_context });

    return new Response(JSON.stringify(insights), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error in crm-ai-insights:', error);
    return new Response(JSON.stringify({ error: (error as Error).message || 'Unknown error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

async function getPipelineData(supabase: any, kam_id?: string, timeframe?: number): Promise<PipelineData> {
  const timeFilter = new Date();
  timeFilter.setDate(timeFilter.getDate() - timeframe!);

  let partnersQuery = supabase
    .from('b2b_parceiros')
    .select(`
      id, nome, estado, setor, localizacao, potencial_estimado_kwh,
      contacto_nome, contacto_email, contacto_telefone,
      created_at, updated_at, motivo_perda, owner_kam_id
    `)
    .gte('created_at', timeFilter.toISOString());

  let contractsQuery = supabase
    .from('b2b_contratos')
    .select(`
      id, nome_empresa, estado, origem, setor, localizacao,
      cma_kwh, duracao_meses, margem_k, comissao_calculada,
      contacto_nome, contacto_email, contacto_telefone,
      created_at, updated_at, id_kam, id_parceiro
    `)
    .gte('created_at', timeFilter.toISOString());

  let activitiesQuery = supabase
    .from('b2b_atividades')
    .select('*')
    .gte('created_at', timeFilter.toISOString());

  // Filter by KAM if specified
  if (kam_id) {
    partnersQuery = partnersQuery.eq('owner_kam_id', kam_id);
    contractsQuery = contractsQuery.eq('id_kam', kam_id);
    activitiesQuery = activitiesQuery.eq('id_kam', kam_id);
  }

  const [partnersResult, contractsResult, activitiesResult, lossReasonsResult] = await Promise.all([
    partnersQuery,
    contractsQuery,
    activitiesQuery,
    supabase.from('b2b_parceiros').select('motivo_perda').not('motivo_perda', 'is', null)
  ]);

  return {
    partners: partnersResult.data || [],
    directDeals: contractsResult.data || [],
    activities: activitiesResult.data || [],
    lossReasons: lossReasonsResult.data || []
  };
}

async function generateAIInsights(type: string, data: PipelineData, kam_id?: string, options?: any) {
  const openAIKey = Deno.env.get('OPENAI_API_KEY');
  if (!openAIKey) {
    throw new Error('OpenAI API key not configured');
  }

  const prompt = buildPrompt(type, data, kam_id);
  console.log('Sending prompt to OpenAI for type:', type);

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${openAIKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: `Você é um assistente de CRM especializado em análise de pipeline B2B para uma empresa de energia. 
          Analise os dados fornecidos e forneça insights estratégicos práticos e acionáveis.
          Sempre responda em português e seja conciso mas informativo.`
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      max_tokens: 2000,
      temperature: 0.3,
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI API error: ${response.status}`);
  }

  const result = await response.json();
  const aiResponse = result.choices[0].message.content;

  // Parse AI response and structure it
  return parseAIResponse(type, aiResponse, data);
}

function buildPrompt(type: string, data: PipelineData, kam_id?: string): string {
  const context = `
  Dados do Pipeline (últimos 30 dias):
  - Parceiros: ${data.partners.length} (Prospecção: ${data.partners.filter(p => p.estado === 'prospeccao').length}, 
    Proposta: ${data.partners.filter(p => p.estado === 'proposta').length}, 
    Ganhos: ${data.partners.filter(p => p.estado === 'fechado_ganho').length}, 
    Perdidos: ${data.partners.filter(p => p.estado === 'fechado_perdido').length})
  - Negócios Diretos: ${data.directDeals.length} (Prospecção: ${data.directDeals.filter(d => d.estado === 'prospeccao').length}, 
    Proposta: ${data.directDeals.filter(d => d.estado === 'proposta').length}, 
    Ganhos: ${data.directDeals.filter(d => d.estado === 'ganho').length}, 
    Perdidos: ${data.directDeals.filter(d => d.estado === 'perdido').length})
  - Atividades registradas: ${data.activities.length}
  - Setores principais: ${[...new Set(data.partners.map(p => p.setor).filter(Boolean))].slice(0, 5).join(', ')}
  `;

  switch (type) {
    case 'pipeline_analysis':
      return `${context}
      
      Analise este pipeline e identifique:
      1. Negócios com maior probabilidade de fechar (considere setor, tempo no pipeline, atividades recentes)
      2. Negócios perdidos com potencial de recuperação
      3. Clientes ganhos que precisam de acompanhamento prioritário
      4. Padrões de conversão por setor/localização
      
      Forneça insights específicos e recomendações práticas.`;

    case 'recommendations':
      return `${context}
      
      Com base nos dados, gere 5 recomendações de ação específicas e prioritárias, como:
      - "Recontactar Cliente X (último contacto há Y dias)"
      - "Focar em setor Y que tem alta taxa de conversão"
      - "Recuperar negócio perdido Z que tem potencial"
      
      Priorize ações que podem gerar resultados rápidos.`;

    case 'patterns':
      return `${context}
      
      Analise os padrões nos dados e identifique:
      1. Principais motivos de perda de negócios
      2. Setores mais promissores
      3. Taxa de conversão por tipo de origem (parceiro vs direto)
      4. Tempo médio de fechamento por tipo de negócio
      5. Insights sobre sazonalidade ou tendências
      
      Forneça insights estratégicos para melhorar a performance.`;

    case 'top_priorities':
      return `${context}
      
      Crie um ranking dos "Top 5 negócios para agir esta semana" considerando:
      - Probabilidade de fechamento
      - Valor potencial (CMA/kWh)
      - Tempo no pipeline
      - Últimas atividades
      - Urgência do follow-up
      
      Para cada negócio, sugira a ação específica a tomar.`;

    default:
      return `${context}\n\nAnalise geral dos dados e forneça insights relevantes.`;
  }
}

function parseAIResponse(type: string, aiResponse: string, data: PipelineData) {
  const baseResponse = {
    type,
    generated_at: new Date().toISOString(),
    summary: aiResponse,
    data_summary: {
      total_partners: data.partners.length,
      total_direct_deals: data.directDeals.length,
      total_activities: data.activities.length,
      conversion_rate: calculateConversionRate(data)
    }
  };

  // Add type-specific structured data
  switch (type) {
    case 'top_priorities':
      return {
        ...baseResponse,
        priorities: extractPriorities(aiResponse, data),
      };

    case 'recommendations':
      return {
        ...baseResponse,
        recommendations: extractRecommendations(aiResponse),
      };

    case 'patterns':
      return {
        ...baseResponse,
        patterns: extractPatterns(aiResponse, data),
      };

    default:
      return baseResponse;
  }
}

function calculateConversionRate(data: PipelineData): number {
  const totalDeals = data.partners.length + data.directDeals.length;
  const wonDeals = data.partners.filter(p => p.estado === 'fechado_ganho').length + 
                   data.directDeals.filter(d => d.estado === 'ganho').length;
  
  return totalDeals > 0 ? Math.round((wonDeals / totalDeals) * 100) : 0;
}

function extractPriorities(response: string, data: PipelineData) {
  // Simple extraction - in production, you might want more sophisticated parsing
  const priorities = [];
  const lines = response.split('\n');
  
  let currentPriority = null;
  for (const line of lines) {
    if (line.match(/^\d+\./)) {
      if (currentPriority) priorities.push(currentPriority);
      currentPriority = {
        rank: priorities.length + 1,
        title: line.replace(/^\d+\.\s*/, ''),
        action: '',
        urgency: 'medium'
      };
    } else if (currentPriority && line.trim()) {
      currentPriority.action += line.trim() + ' ';
    }
  }
  
  if (currentPriority) priorities.push(currentPriority);
  return priorities.slice(0, 5);
}

function extractRecommendations(response: string) {
  const recommendations = [];
  const lines = response.split('\n');
  
  for (const line of lines) {
    if (line.includes('Recontactar') || line.includes('Focar') || line.includes('Recuperar') || line.includes('-')) {
      const cleanLine = line.replace(/^[\s\-\*\d\.]+/, '').trim();
      if (cleanLine) {
        recommendations.push({
          action: cleanLine,
          type: getRecommendationType(cleanLine),
          priority: 'high'
        });
      }
    }
  }
  
  return recommendations.slice(0, 8);
}

function getRecommendationType(action: string): string {
  if (action.toLowerCase().includes('recontactar')) return 'follow_up';
  if (action.toLowerCase().includes('recuperar')) return 'recovery';
  if (action.toLowerCase().includes('focar')) return 'strategy';
  if (action.toLowerCase().includes('acompanha')) return 'monitoring';
  return 'general';
}

function extractPatterns(response: string, data: PipelineData) {
  return {
    loss_reasons: [...new Set(data.lossReasons.map(lr => lr.motivo_perda).filter(Boolean))],
    top_sectors: [...new Set(data.partners.map(p => p.setor).filter(Boolean))].slice(0, 5),
    conversion_by_source: {
      partners: calculateSourceConversion(data.partners),
      direct: calculateSourceConversion(data.directDeals)
    },
    insights: response
  };
}

function calculateSourceConversion(deals: any[]): number {
  if (!deals.length) return 0;
  const won = deals.filter(d => d.estado === 'fechado_ganho' || d.estado === 'ganho').length;
  return Math.round((won / deals.length) * 100);
}

// New functions for advanced AI features
async function processStrategicSuggestions(supabase: any, kam_id?: string) {
  if (!kam_id) return;
  
  try {
    // Call the database function to process suggestions
    await supabase.rpc('process_intelligent_suggestions');
    console.log('Strategic suggestions processed for KAM:', kam_id);
  } catch (error) {
    console.error('Error processing strategic suggestions:', error);
  }
}