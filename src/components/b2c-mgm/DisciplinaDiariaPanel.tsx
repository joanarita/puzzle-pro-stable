import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { CheckCircle2, XCircle, Target, TrendingUp } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useRedeMGM } from "@/hooks/useRedeMGM";

export const DisciplinaDiariaPanel = () => {
  const { profile } = useAuth();
  const { contacts } = useRedeMGM();

  const disciplina = useMemo(() => {
    if (!profile || !contacts) return null;

    const isKAM = profile.role === 'kam';
    const meta_fechos = isKAM ? 2 : 3;
    const meta_contactos = 5;

    const hoje = new Date().toISOString().split('T')[0];
    
    // Contactos criados hoje
    const contactos_hoje = contacts.filter(c => 
      c.created_at.startsWith(hoje)
    ).length;

    // Fechos hoje (convertidos)
    const fechos_hoje = contacts.filter(c => 
      c.created_at.startsWith(hoje) && c.estado === 'convertido'
    ).length;

    // Dias sem registo este mês
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const diasComRegisto = new Set(
      contacts
        .filter(c => new Date(c.created_at) >= startOfMonth)
        .map(c => c.created_at.split('T')[0])
    );

    const now = new Date();
    const diasPassados = Math.floor((now.getTime() - startOfMonth.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    const dias_sem_registo = Math.max(0, diasPassados - diasComRegisto.size);

    const metas_cumpridas = contactos_hoje >= meta_contactos && fechos_hoje >= meta_fechos;

    return {
      contactos_hoje,
      fechos_hoje,
      meta_contactos,
      meta_fechos,
      metas_cumpridas,
      dias_sem_registo,
    };
  }, [profile, contacts]);

  if (!disciplina) {
    return null;
  }

  return (
    <Card 
      className="border-2"
      style={{ 
        backgroundColor: 'hsl(var(--card))', 
        borderColor: disciplina.metas_cumpridas ? 'hsl(var(--success))' : 'hsl(var(--destructive))' 
      }}
    >
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Target className="w-5 h-5" />
            Disciplina Diária
          </div>
          {disciplina.metas_cumpridas ? (
            <Badge variant="default" className="bg-green-500">
              <CheckCircle2 className="w-3 h-3 mr-1" />
              Metas Cumpridas
            </Badge>
          ) : (
            <Badge variant="destructive">
              <XCircle className="w-3 h-3 mr-1" />
              Abaixo da Meta
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Alertas */}
        {disciplina.dias_sem_registo > 0 && (
          <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
            <p className="text-sm text-foreground/90">
              ⚠️ <strong>{disciplina.dias_sem_registo} dia(s)</strong> sem registo de contactos este mês
            </p>
          </div>
        )}

        {!disciplina.metas_cumpridas && (
          <div className="p-3 bg-orange-500/10 border border-orange-500/20 rounded-lg">
            <p className="text-sm text-foreground/90">
              📌 Ainda não atingiste as metas diárias. Continua a trabalhar!
            </p>
          </div>
        )}

        {/* Progress Bars */}
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-sm text-foreground/90">Novos Contactos Hoje</span>
              <Badge variant={disciplina.contactos_hoje >= disciplina.meta_contactos ? "default" : "secondary"}>
                {disciplina.contactos_hoje} / {disciplina.meta_contactos}
              </Badge>
            </div>
            <Progress 
              value={Math.min(100, (disciplina.contactos_hoje / disciplina.meta_contactos) * 100)} 
              className="h-2"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-sm text-foreground/90">Fechos Hoje</span>
              <Badge variant={disciplina.fechos_hoje >= disciplina.meta_fechos ? "default" : "secondary"}>
                {disciplina.fechos_hoje} / {disciplina.meta_fechos}
              </Badge>
            </div>
            <Progress 
              value={Math.min(100, (disciplina.fechos_hoje / disciplina.meta_fechos) * 100)} 
              className="h-2"
            />
          </div>
        </div>

        {/* Metas Info */}
        <div className="pt-3 border-t border-border/50">
          <p className="text-xs text-foreground/70 flex items-center gap-1">
            <TrendingUp className="w-3 h-3" />
            Metas diárias: {disciplina.meta_contactos} contactos + {disciplina.meta_fechos} fechos
          </p>
        </div>
      </CardContent>
    </Card>
  );
};
