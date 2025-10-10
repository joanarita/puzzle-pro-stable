import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  user_id: string;
  priority: string;
  channels: string[];
}

const supabase = createClient(
  Deno.env.get("SUPABASE_URL") ?? "",
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
);

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log("Starting B2B alerts processing...");

    // Process alerts using the database function
    const { data: alertCount, error: processError } = await supabase.rpc('process_b2b_alerts');
    
    if (processError) {
      console.error("Error processing alerts:", processError);
      throw processError;
    }

    console.log(`Generated ${alertCount} new alerts`);

    // Get pending email notifications
    const { data: emailNotifications, error: emailError } = await supabase
      .from('b2b_notifications')
      .select(`
        *,
        profiles!b2b_notifications_user_id_fkey(nome, email)
      `)
      .contains('channels', '["email"]')
      .eq('email_status', 'pending')
      .limit(50);

    if (emailError) {
      console.error("Error fetching email notifications:", emailError);
      throw emailError;
    }

    let emailsSent = 0;

    // Process email notifications
    if (emailNotifications && emailNotifications.length > 0) {
      for (const notification of emailNotifications) {
        try {
          // Send email using send-notification-email function
          const { error: emailSendError } = await supabase.functions.invoke('send-notification-email', {
            body: {
              notification: {
                id: notification.id,
                type: notification.type,
                title: notification.title,
                message: notification.message,
                priority: notification.priority,
                user_email: notification.profiles?.email,
                user_name: notification.profiles?.nome
              }
            }
          });

          if (!emailSendError) {
            // Update notification as email sent
            await supabase
              .from('b2b_notifications')
              .update({
                email_status: 'sent',
                email_sent_at: new Date().toISOString()
              })
              .eq('id', notification.id);

            emailsSent++;
          } else {
            console.error(`Failed to send email for notification ${notification.id}:`, emailSendError);
            
            // Mark as failed
            await supabase
              .from('b2b_notifications')
              .update({ email_status: 'failed' })
              .eq('id', notification.id);
          }
        } catch (error) {
          console.error(`Error sending email for notification ${notification.id}:`, error);
        }
      }
    }

    console.log(`Sent ${emailsSent} email notifications`);

    return new Response(
      JSON.stringify({
        success: true,
        alertsGenerated: alertCount,
        emailsSent: emailsSent,
        timestamp: new Date().toISOString()
      }),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          ...corsHeaders,
        },
      }
    );

  } catch (error: any) {
    console.error("Error in process-alerts function:", error);
    
    return new Response(
      JSON.stringify({ 
        error: error.message || "Internal server error",
        timestamp: new Date().toISOString()
      }),
      {
        status: 500,
        headers: { 
          "Content-Type": "application/json", 
          ...corsHeaders 
        },
      }
    );
  }
};

serve(handler);