import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

const handler = async (req: Request): Promise<Response> => {
  console.log('Processing activity notifications...');

  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Process due notifications
    console.log('Checking for activities due soon and overdue...');
    const { data: processResult, error: processError } = await supabase
      .rpc('process_activity_due_notifications');

    if (processError) {
      throw processError;
    }

    const notificationsCreated = processResult || 0;
    console.log(`Created ${notificationsCreated} due date notifications`);

    // Get pending telegram notifications
    console.log('Processing pending telegram notifications...');
    const { data: pendingNotifications, error: fetchError } = await supabase
      .from('b2b_notifications')
      .select(`
        id, type, title, message, user_id, priority, channels,
        telegram_status, created_at, metadata
      `)
      .contains('channels', '["telegram"]')
      .in('telegram_status', ['pending', 'failed'])
      .order('created_at', { ascending: true })
      .limit(50);

    if (fetchError) {
      throw fetchError;
    }

    let telegramsSent = 0;
    const telegramResults = [];

    // Process each pending telegram notification
    for (const notification of pendingNotifications || []) {
      try {
        console.log(`Processing telegram notification ${notification.id} for user ${notification.user_id}`);

        // Format message for Telegram
        const telegramMessage = formatTelegramMessage(notification);

        // Send to telegram function
        const telegramResponse = await supabase.functions.invoke('send-telegram-notification', {
          body: {
            user_id: notification.user_id,
            notification_id: notification.id,
            message: telegramMessage
          }
        });

        if (telegramResponse.error) {
          console.error(`Telegram notification failed for ${notification.id}:`, telegramResponse.error);
          telegramResults.push({
            notification_id: notification.id,
            success: false,
            error: telegramResponse.error.message
          });
        } else {
          console.log(`Telegram notification sent for ${notification.id}`);
          telegramsSent++;
          telegramResults.push({
            notification_id: notification.id,
            success: true
          });
        }

        // Small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 100));

      } catch (error: any) {
        console.error(`Error processing telegram notification ${notification.id}:`, error);
        telegramResults.push({
          notification_id: notification.id,
          success: false,
          error: error.message
        });
      }
    }

    const response = {
      success: true,
      notifications_created: notificationsCreated,
      telegram_notifications_processed: pendingNotifications?.length || 0,
      telegram_notifications_sent: telegramsSent,
      telegram_results: telegramResults
    };

    console.log('Activity notifications processing completed:', response);

    return new Response(
      JSON.stringify(response),
      { 
        status: 200, 
        headers: { 'Content-Type': 'application/json', ...corsHeaders } 
      }
    );

  } catch (error: any) {
    console.error('Error in process-activity-notifications function:', error);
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

function formatTelegramMessage(notification: any): string {
  const { title, message, type, metadata, priority } = notification;
  
  // Add emoji based on notification type
  let emoji = '📢';
  switch (type) {
    case 'activity_assigned':
      emoji = '📋';
      break;
    case 'activity_due_soon':
      emoji = '⏰';
      break;
    case 'activity_overdue':
      emoji = '🚨';
      break;
    case 'activity_paused':
      emoji = '⏸️';
      break;
    case 'activity_resumed':
      emoji = '▶️';
      break;
    case 'activity_transferred':
      emoji = '🔄';
      break;
  }

  // Add priority indicator
  let priorityEmoji = '';
  if (priority === 'high') {
    priorityEmoji = '🔴 ';
  } else if (priority === 'normal') {
    priorityEmoji = '🟡 ';
  }

  let formattedMessage = `${priorityEmoji}${emoji} <b>${title}</b>\n\n${message}`;

  // Add metadata if available
  if (metadata?.due_date) {
    const dueDate = new Date(metadata.due_date);
    formattedMessage += `\n\n📅 Prazo: ${dueDate.toLocaleDateString('pt-PT')}`;
  }

  if (metadata?.partner_name) {
    formattedMessage += `\n🏢 Parceiro: ${metadata.partner_name}`;
  }

  if (metadata?.contract_name) {
    formattedMessage += `\n📄 Cliente: ${metadata.contract_name}`;
  }

  // Add timestamp
  const timestamp = new Date().toLocaleString('pt-PT');
  formattedMessage += `\n\n🕐 ${timestamp}`;

  return formattedMessage;
}

serve(handler);