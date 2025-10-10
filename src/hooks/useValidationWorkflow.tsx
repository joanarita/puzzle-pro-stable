import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export const useValidationWorkflow = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Approve registro
  const approveRegistro = useMutation({
    mutationFn: async ({ registoId, notes }: { registoId: string; notes?: string }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Update registro status
      const { data: registro, error: updateError } = await supabase
        .from('registos_diarios')
        .update({
          status: 'validado',
          aprovado_por: user.id,
          data_aprovacao: new Date().toISOString(),
          notas_coordenacao: notes,
        })
        .eq('id', registoId)
        .select()
        .single();

      if (updateError) throw updateError;

      // Check for missions progress
      const totalContracts = (registro.contratos_energia || 0) + 
                            (registro.contratos_gas || 0) + 
                            (registro.contratos_solares || 0);

      // Update mission progress if applicable
      const { data: activeMissions } = await supabase
        .from('missoes_estrategicas')
        .select('*')
        .eq('ativo', true)
        .eq('meta_tipo', 'contratos');

      if (activeMissions && activeMissions.length > 0) {
        for (const mission of activeMissions) {
          const { data: progress } = await supabase
            .from('missoes_progresso')
            .select('*')
            .eq('missao_id', mission.id)
            .eq('user_id', registro.user_id)
            .maybeSingle();

          if (progress) {
            const newProgress = progress.progresso_atual + totalContracts;
            const completed = newProgress >= mission.meta_valor;

            await supabase
              .from('missoes_progresso')
              .update({
                progresso_atual: newProgress,
                concluida: completed,
                data_conclusao: completed ? new Date().toISOString() : null,
              })
              .eq('id', progress.id);

            // Create notification if mission completed
            if (completed && !progress.concluida) {
              await supabase
                .from('b2b_notifications')
                .insert({
                  type: 'mission_completed',
                  title: '🎯 Missão Concluída!',
                  message: `Parabéns! Completaste a missão "${mission.titulo}". Recompensa: ${mission.recompensa_valor}€`,
                  user_id: registro.user_id,
                  priority: 'high',
                  channels: ['in_app', 'telegram'],
                  metadata: {
                    mission_id: mission.id,
                    mission_title: mission.titulo,
                    reward: mission.recompensa_valor,
                  },
                });
            }
          } else {
            // Create initial progress
            await supabase
              .from('missoes_progresso')
              .insert({
                missao_id: mission.id,
                user_id: registro.user_id,
                progresso_atual: totalContracts,
                concluida: totalContracts >= mission.meta_valor,
                data_conclusao: totalContracts >= mission.meta_valor ? new Date().toISOString() : null,
              });
          }
        }
      }

      // Notify user of validation
      await supabase
        .from('b2b_notifications')
        .insert({
          type: 'registro_validation',
          title: '✅ Registo Aprovado',
          message: `O teu registo de ${new Date(registro.data_registo).toLocaleDateString()} foi validado pela coordenação.`,
          user_id: registro.user_id,
          priority: 'normal',
          channels: ['in_app'],
          metadata: {
            registro_id: registoId,
            data_registo: registro.data_registo,
          },
        });

      return registro;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['registos-pendentes'] });
      queryClient.invalidateQueries({ queryKey: ['registos-diarios'] });
      queryClient.invalidateQueries({ queryKey: ['global-reports'] });
      toast({
        title: 'Registo Aprovado',
        description: 'O registo foi validado com sucesso.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Erro ao Aprovar',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  // Reject registro
  const rejectRegistro = useMutation({
    mutationFn: async ({ registoId, reason }: { registoId: string; reason: string }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data: registro, error } = await supabase
        .from('registos_diarios')
        .update({
          status: 'rejeitado',
          aprovado_por: user.id,
          notas_coordenacao: reason,
        })
        .eq('id', registoId)
        .select()
        .single();

      if (error) throw error;

      // Notify user of rejection
      await supabase
        .from('b2b_notifications')
        .insert({
          type: 'registro_validation',
          title: '❌ Registo Rejeitado',
          message: `O teu registo de ${new Date(registro.data_registo).toLocaleDateString()} foi rejeitado. Motivo: ${reason}`,
          user_id: registro.user_id,
          priority: 'high',
          channels: ['in_app', 'telegram'],
          metadata: {
            registro_id: registoId,
            data_registo: registro.data_registo,
            reason,
          },
        });

      return registro;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['registos-pendentes'] });
      queryClient.invalidateQueries({ queryKey: ['registos-diarios'] });
      toast({
        title: 'Registo Rejeitado',
        description: 'O registo foi rejeitado.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Erro ao Rejeitar',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  return {
    approveRegistro: approveRegistro.mutate,
    rejectRegistro: rejectRegistro.mutate,
    isApproving: approveRegistro.isPending,
    isRejecting: rejectRegistro.isPending,
  };
};