import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const supabase = createClient(supabaseUrl, supabaseKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    });

    console.log('Processing B2B alerts...');

    // Call the database function to process alerts
    const { data: alertCount, error: processError } = await supabase
      .rpc('process_b2b_alerts');

    if (processError) {
      console.error('Error processing alerts:', processError);
      throw processError;
    }

    console.log(`Processed ${alertCount || 0} new alerts`);

    // Also run the enhanced function if it exists
    try {
      const { data: enhancedCount, error: enhancedError } = await supabase
        .rpc('process_b2b_alerts_enhanced');

      if (!enhancedError) {
        console.log(`Enhanced processing created ${enhancedCount || 0} additional alerts`);
      }
    } catch (error) {
      console.log('Enhanced alert processing not available, using basic version only');
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        alerts_processed: alertCount || 0,
        timestamp: new Date().toISOString()
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );

  } catch (error) {
    console.error('Error in process-b2b-alerts function:', error);
    
    return new Response(
      JSON.stringify({ 
        error: (error as Error).message || 'Unknown error',
        details: 'Failed to process B2B alerts'
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});