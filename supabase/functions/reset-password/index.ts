import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@3.2.0";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.58.0';

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));
const supabaseAdmin = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
);

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface ResetPasswordRequest {
  email: string;
  userId: string;
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { email, userId }: ResetPasswordRequest = await req.json();

    console.log('Resetting password for user:', email);

    // Generate new password
    const generatePassword = () => {
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789@#$%';
      let password = '';
      for (let i = 0; i < 12; i++) {
        password += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      return password;
    };

    const newPassword = generatePassword();

    // Update password using admin client
    const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(
      userId,
      { password: newPassword }
    );

    if (updateError) {
      throw new Error(`Failed to update password: ${updateError.message}`);
    }

    // Get user profile info
    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('nome, role')
      .eq('id', userId)
      .single();

    const roleLabels: Record<string, string> = {
      comercial: "Comercial",
      kam: "KAM",
      coordenacao: "Coordenação",
      direcao: "Direção"
    };

    // Send email with new password
    const emailResponse = await resend.emails.send({
      from: "Puzzle Pro <onboarding@resend.dev>",
      to: [email],
      subject: "Password Redefinida - Puzzle Pro 🔑",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #f59e0b, #d97706); padding: 30px; text-align: center; border-radius: 12px 12px 0 0;">
            <h1 style="color: white; margin: 0; font-size: 28px; font-weight: bold;">
              🔑 Password Redefinida
            </h1>
            <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0; font-size: 16px;">
              Puzzle Pro - Acesso Restaurado
            </p>
          </div>
          
          <div style="background: white; padding: 40px; border-radius: 0 0 12px 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.1);">
            <h2 style="color: #1f2937; margin: 0 0 20px 0; font-size: 24px;">
              Olá, ${profile?.nome || 'Explorador'}! 🔄
            </h2>
            
            <p style="color: #4b5563; line-height: 1.6; margin-bottom: 20px;">
              A sua password foi redefinida com sucesso por um administrador. 
              Pode agora aceder à plataforma com as novas credenciais abaixo.
            </p>
            
            <div style="background: #fef3c7; border: 1px solid #f59e0b; border-radius: 8px; padding: 20px; margin: 20px 0;">
              <h3 style="color: #92400e; margin: 0 0 15px 0; font-size: 18px;">
                🔑 Nova Password:
              </h3>
              <p style="margin: 8px 0; color: #4b5563;">
                <strong>Email:</strong> ${email}
              </p>
              <p style="margin: 8px 0; color: #4b5563;">
                <strong>Nova Password:</strong> 
                <code style="background: #e5e7eb; padding: 4px 8px; border-radius: 4px; font-family: monospace; font-size: 16px;">
                  ${newPassword}
                </code>
              </p>
            </div>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${Deno.env.get('SUPABASE_URL')?.replace('https://zxkfqzepjfsyuyhcouyy.supabase.co', 'https://730d3112-d14c-4bbc-86a9-336f8db58356.lovableproject.com')}/auth" 
                 style="background: linear-gradient(135deg, #f59e0b, #d97706); color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block; font-size: 16px;">
                🚀 Aceder à Plataforma
              </a>
            </div>
            
            <div style="background: #fee2e2; border: 1px solid #ef4444; border-radius: 8px; padding: 15px; margin: 20px 0;">
              <p style="margin: 0; color: #dc2626; font-size: 14px;">
                🛡️ <strong>Segurança:</strong> Por favor, altere esta password no seu primeiro acesso para uma que apenas você conheça.
              </p>
            </div>
            
            <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">
            
            <p style="color: #6b7280; font-size: 14px; text-align: center; margin: 0;">
              Se não solicitou esta alteração, contacte imediatamente um administrador.<br>
              <strong>Mantenha-se seguro na sua jornada Puzzle Pro!</strong> ✨
            </p>
          </div>
        </div>
      `,
    });

    console.log("Password reset email sent successfully:", emailResponse);

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        ...corsHeaders,
      },
    });
  } catch (error: any) {
    console.error("Error in reset-password function:", error);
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