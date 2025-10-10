import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
// Temporarily commented out due to version compatibility
// import { Resend } from "npm:resend@3.5.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface NotificationEmailRequest {
  notification: {
    id: string;
    type: string;
    title: string;
    message: string;
    priority: string;
    user_email: string;
    user_name: string;
  };
}

// const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Temporarily return success for compatibility
    return new Response(
      JSON.stringify({
        success: true,
        message: "Email functionality temporarily disabled - alerts will work via in-app notifications"
      }),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          ...corsHeaders,
        },
      }
    );

    /*
    const { notification }: NotificationEmailRequest = await req.json();

    if (!notification || !notification.user_email) {
      throw new Error("Missing notification data or user email");
    }

    // Determine email subject and styling based on notification type and priority
    let subject = `🔔 ${notification.title}`;
    let priorityColor = "#3B82F6"; // blue
    let priorityIcon = "🔔";

    if (notification.priority === 'high' || notification.priority === 'critical') {
      subject = `🚨 URGENTE: ${notification.title}`;
      priorityColor = "#EF4444"; // red
      priorityIcon = "🚨";
    }

    // Get action URL based on notification type
    let actionUrl = "https://yourapp.com/kam/crm-b2b";
    let actionText = "Ver CRM B2B";

    if (notification.type.includes('alert_')) {
      actionText = "Verificar Pipeline";
    } else if (notification.type.includes('lembrete_')) {
      actionText = "Contactar Cliente";
    }

    // Create email HTML
    const emailHtml = `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>${notification.title}</title>
    </head>
    <body style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; margin: 0; padding: 20px; background-color: #f4f4f4;">
        <div style="max-width: 600px; margin: 0 auto; background: white; border-radius: 10px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
            <!-- Header -->
            <div style="background: linear-gradient(135deg, ${priorityColor} 0%, ${priorityColor}99 100%); color: white; padding: 30px 20px; text-align: center;">
                <h1 style="margin: 0; font-size: 24px; font-weight: 600;">
                    ${priorityIcon} ${notification.title}
                </h1>
            </div>
            
            <!-- Content -->
            <div style="padding: 30px 20px;">
                <p style="margin: 0 0 20px 0; font-size: 16px; color: #333;">
                    Olá <strong>${notification.user_name || 'KAM'}</strong>,
                </p>
                
                <div style="background: #f8f9fa; border-left: 4px solid ${priorityColor}; padding: 20px; margin: 20px 0; border-radius: 0 8px 8px 0;">
                    <p style="margin: 0; font-size: 16px; color: #555;">
                        ${notification.message}
                    </p>
                </div>
                
                <div style="text-align: center; margin: 30px 0;">
                    <a href="${actionUrl}" style="display: inline-block; background: ${priorityColor}; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 16px;">
                        ${actionText}
                    </a>
                </div>
                
                <div style="border-top: 1px solid #eee; padding-top: 20px; margin-top: 30px;">
                    <p style="margin: 0; font-size: 14px; color: #666;">
                        <strong>Dicas importantes:</strong>
                    </p>
                    <ul style="font-size: 14px; color: #666; padding-left: 20px;">
                        ${getNotificationTips(notification.type)}
                    </ul>
                </div>
            </div>
            
            <!-- Footer -->
            <div style="background: #f8f9fa; padding: 20px; text-align: center; font-size: 12px; color: #666;">
                <p style="margin: 0;">
                    Este é um alerta automático do sistema CRM B2B.<br>
                    Para parar de receber estes emails, contacte o administrador.
                </p>
            </div>
        </div>
    </body>
    </html>
    `;

    const emailResponse = await resend.emails.send({
      from: "CRM B2B <crm@puzzle-energy.com>",
      to: [notification.user_email],
      subject: subject,
      html: emailHtml,
    });

    console.log("Email sent successfully:", emailResponse);

    return new Response(
      JSON.stringify({
        success: true,
        emailId: emailResponse.data?.id,
        notificationId: notification.id
      }),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          ...corsHeaders,
        },
      }
    );
    */

  } catch (error: any) {
    console.error("Error sending notification email:", error);
    
    return new Response(
      JSON.stringify({ 
        error: error.message || "Failed to send email" 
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

// Helper function to get notification tips
function getNotificationTips(type: string): string {
  switch (type) {
    case 'alert_prospeccao':
      return `
        <li>Contacte o parceiro o mais rapidamente possível</li>
        <li>Atualize o estado do negócio após o contacto</li>
        <li>Documente a interação nas atividades</li>
      `;
    case 'alert_proposta':
      return `
        <li>Verifique se a proposta foi recebida pelo cliente</li>
        <li>Agende follow-up para esclarecimentos</li>
        <li>Considere ajustar a proposta se necessário</li>
      `;
    case 'lembrete_pos_venda':
      return `
        <li>Contacte para verificar satisfação do cliente</li>
        <li>Identifique oportunidades de cross-sell</li>
        <li>Recolha feedback para melhorar o serviço</li>
      `;
    case 'lembrete_reabordagem':
      return `
        <li>Analise os motivos da perda anterior</li>
        <li>Prepare nova proposta adaptada</li>
        <li>Considere diferentes condições comerciais</li>
      `;
    default:
      return `
        <li>Aceda ao CRM para mais detalhes</li>
        <li>Atualize o estado após tomar ação</li>
        <li>Documente todas as interações</li>
      `;
  }
}

serve(handler);