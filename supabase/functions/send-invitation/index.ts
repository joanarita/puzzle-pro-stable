import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@3.2.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface InvitationRequest {
  email: string;
  nome: string;
  role: string;
  tempPassword: string;
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { email, nome, role, tempPassword }: InvitationRequest = await req.json();

    console.log('Sending invitation email to:', email);

    const roleLabels: Record<string, string> = {
      comercial: "Comercial",
      kam: "KAM",
      coordenacao: "Coordenação",
      direcao: "Direção"
    };

    const emailResponse = await resend.emails.send({
      from: "Puzzle Pro <onboarding@resend.dev>",
      to: [email],
      subject: "Bem-vindo à Plataforma Puzzle Pro! ✨",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #3b82f6, #8b5cf6); padding: 30px; text-align: center; border-radius: 12px 12px 0 0;">
            <h1 style="color: white; margin: 0; font-size: 28px; font-weight: bold;">
              🧩 Puzzle Pro
            </h1>
            <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0; font-size: 16px;">
              Sua jornada encantadora começa aqui!
            </p>
          </div>
          
          <div style="background: white; padding: 40px; border-radius: 0 0 12px 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.1);">
            <h2 style="color: #1f2937; margin: 0 0 20px 0; font-size: 24px;">
              Olá, ${nome}! ✨
            </h2>
            
            <p style="color: #4b5563; line-height: 1.6; margin-bottom: 20px;">
              Parabéns! Foi convidado para se juntar à nossa plataforma como <strong>${roleLabels[role] || role}</strong>. 
              Estamos entusiasmados por tê-lo na nossa equipa de exploradores!
            </p>
            
            <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h3 style="color: #1f2937; margin: 0 0 15px 0; font-size: 18px;">
                🔑 As suas credenciais de acesso:
              </h3>
              <p style="margin: 8px 0; color: #4b5563;">
                <strong>Email:</strong> ${email}
              </p>
              <p style="margin: 8px 0; color: #4b5563;">
                <strong>Password temporária:</strong> 
                <code style="background: #e5e7eb; padding: 4px 8px; border-radius: 4px; font-family: monospace;">
                  ${tempPassword}
                </code>
              </p>
            </div>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${Deno.env.get('SUPABASE_URL')?.replace('https://zxkfqzepjfsyuyhcouyy.supabase.co', 'https://730d3112-d14c-4bbc-86a9-336f8db58356.lovableproject.com')}/auth" 
                 style="background: linear-gradient(135deg, #3b82f6, #8b5cf6); color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block; font-size: 16px;">
                🚀 Aceder à Plataforma
              </a>
            </div>
            
            <div style="background: #fef3c7; border: 1px solid #f59e0b; border-radius: 8px; padding: 15px; margin: 20px 0;">
              <p style="margin: 0; color: #92400e; font-size: 14px;">
                ⚠️ <strong>Importante:</strong> Por segurança, recomendamos que altere a sua password no primeiro acesso.
              </p>
            </div>
            
            <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">
            
            <p style="color: #6b7280; font-size: 14px; text-align: center; margin: 0;">
              Se tem dúvidas, não hesite em contactar a equipa de suporte.<br>
              <strong>Encante-se com cada conquista!</strong> ✨
            </p>
          </div>
        </div>
      `,
    });

    console.log("Invitation email sent successfully:", emailResponse);

    return new Response(JSON.stringify(emailResponse), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        ...corsHeaders,
      },
    });
  } catch (error: any) {
    console.error("Error in send-invitation function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);