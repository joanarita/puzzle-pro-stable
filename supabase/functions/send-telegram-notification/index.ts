import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const telegramBotToken = Deno.env.get('TELEGRAM_BOT_TOKEN')!;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

interface TelegramRequest {
  user_id: string;
  notification_id: string;
  message: string;
  chat_id?: string;
}

interface UserTelegramProfile {
  telegram_chat_id: string;
  telegram_username?: string;
  notifications_enabled: boolean;
}

const handler = async (req: Request): Promise<Response> => {
  console.log('Telegram notification request received');

  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { user_id, notification_id, message, chat_id }: TelegramRequest = await req.json();
    console.log('Processing telegram notification for user:', user_id);

    if (!telegramBotToken) {
      throw new Error('TELEGRAM_BOT_TOKEN not configured');
    }

    let targetChatId = chat_id;

    // Get user's telegram chat ID if not provided
    if (!targetChatId) {
      console.log('Looking up user telegram profile...');
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('telegram_chat_id, telegram_username, notifications_enabled')
        .eq('user_id', user_id)
        .single();

      if (profileError || !profile?.telegram_chat_id) {
        console.log('User telegram profile not found or incomplete:', profileError);
        // Update notification status to failed
        await supabase
          .from('b2b_notifications')
          .update({ 
            telegram_status: 'failed',
            telegram_sent_at: new Date().toISOString()
          })
          .eq('id', notification_id);
        
        return new Response(
          JSON.stringify({ 
            success: false, 
            error: 'User telegram profile not configured' 
          }),
          { 
            status: 400, 
            headers: { 'Content-Type': 'application/json', ...corsHeaders } 
          }
        );
      }

      if (!profile.notifications_enabled) {
        console.log('User has telegram notifications disabled');
        await supabase
          .from('b2b_notifications')
          .update({ 
            telegram_status: 'disabled',
            telegram_sent_at: new Date().toISOString()
          })
          .eq('id', notification_id);
        
        return new Response(
          JSON.stringify({ 
            success: true, 
            message: 'Telegram notifications disabled for user' 
          }),
          { 
            status: 200, 
            headers: { 'Content-Type': 'application/json', ...corsHeaders } 
          }
        );
      }

      targetChatId = profile.telegram_chat_id;
    }

    // Send message to Telegram
    console.log('Sending message to Telegram chat:', targetChatId);
    const telegramResponse = await fetch(
      `https://api.telegram.org/bot${telegramBotToken}/sendMessage`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          chat_id: targetChatId,
          text: message,
          parse_mode: 'HTML',
          disable_web_page_preview: true,
        }),
      }
    );

    const telegramResult = await telegramResponse.json();
    console.log('Telegram API response:', telegramResult);

    if (!telegramResponse.ok) {
      throw new Error(`Telegram API error: ${telegramResult.description || 'Unknown error'}`);
    }

    // Update notification status to sent
    const { error: updateError } = await supabase
      .from('b2b_notifications')
      .update({ 
        telegram_status: 'sent',
        telegram_sent_at: new Date().toISOString()
      })
      .eq('id', notification_id);

    if (updateError) {
      console.error('Error updating notification status:', updateError);
    }

    console.log('Telegram notification sent successfully');
    return new Response(
      JSON.stringify({ 
        success: true, 
        message_id: telegramResult.result.message_id 
      }),
      { 
        status: 200, 
        headers: { 'Content-Type': 'application/json', ...corsHeaders } 
      }
    );

  } catch (error: any) {
    console.error('Error in send-telegram-notification function:', error);

    // Try to update notification status to failed
    try {
      const body = await req.json();
      if (body.notification_id) {
        await supabase
          .from('b2b_notifications')
          .update({ 
            telegram_status: 'failed',
            telegram_sent_at: new Date().toISOString()
          })
          .eq('id', body.notification_id);
      }
    } catch (updateError) {
      console.error('Error updating failed notification status:', updateError);
    }

    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message 
      }),
      { 
        status: 500, 
        headers: { 'Content-Type': 'application/json', ...corsHeaders } 
      }
    );
  }
};

serve(handler);