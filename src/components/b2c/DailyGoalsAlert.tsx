import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle, CheckCircle2, Target } from "lucide-react";
import { useDailyMGMGoals } from "@/hooks/useDailyMGMGoals";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

export const DailyGoalsAlert = () => {
  const { data: goals, isLoading } = useDailyMGMGoals();

  if (isLoading || !goals) return null;

  const contratosProgress = (goals.contratosFechados / goals.metaContratos) * 100;
  const contactosProgress = (goals.novosContactos / goals.metaContactos) * 100;

  return (
    <div className="space-y-4">
      {/* Main Alert */}
      {!goals.atingiuMetas && (
        <Alert 
          variant={!goals.atingiuContratos ? "destructive" : "default"}
          className="border-2"
        >
          <AlertCircle className="h-5 w-5" />
          <AlertTitle className="text-lg font-bold">
            ⚠️ Metas Diárias Obrigatórias
          </AlertTitle>
          <AlertDescription className="text-base mt-2">
            {!goals.atingiuContratos && (
              <div>
                Ainda não atingiste os <strong>{goals.metaContratos} fechos obrigatórios</strong> de hoje. 
                Tens {goals.contratosFechados}/{goals.metaContratos} contratos fechados.
              </div>
            )}
            {!goals.atingiuContactos && (
              <div className="mt-1">
                Precisas de registar <strong>{goals.metaContactos} novos contactos</strong> hoje. 
                Tens {goals.novosContactos}/{goals.metaContactos} contactos registados.
              </div>
            )}
          </AlertDescription>
        </Alert>
      )}

      {goals.atingiuMetas && (
        <Alert variant="default" className="border-2 border-green-500 bg-green-50 dark:bg-green-950">
          <CheckCircle2 className="h-5 w-5 text-green-600" />
          <AlertTitle className="text-lg font-bold text-green-700 dark:text-green-400">
            🎯 Metas Diárias Atingidas!
          </AlertTitle>
          <AlertDescription className="text-base mt-2 text-green-600 dark:text-green-300">
            Parabéns! Completaste as metas obrigatórias de hoje: {goals.metaContratos} fechos e {goals.metaContactos} novos contactos.
          </AlertDescription>
        </Alert>
      )}

      {/* Progress Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card style={{ 
          backgroundColor: 'hsl(var(--card))', 
          borderColor: goals.atingiuContratos ? 'hsl(var(--primary))' : 'hsl(var(--destructive))',
          borderWidth: '2px'
        }}>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Target className="w-4 h-4" />
              Contratos Fechados Hoje
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-2xl font-bold">
                  {goals.contratosFechados}/{goals.metaContratos}
                </span>
                {goals.atingiuContratos && (
                  <CheckCircle2 className="w-6 h-6 text-green-500" />
                )}
              </div>
              <Progress value={Math.min(contratosProgress, 100)} className="h-2" />
              <p className="text-xs text-muted-foreground">
                Meta {goals.role === 'comercial' ? 'Comercial' : 'KAM'}: {goals.metaContratos} fechos/dia
              </p>
            </div>
          </CardContent>
        </Card>

        <Card style={{ 
          backgroundColor: 'hsl(var(--card))', 
          borderColor: goals.atingiuContactos ? 'hsl(var(--primary))' : 'hsl(var(--destructive))',
          borderWidth: '2px'
        }}>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Target className="w-4 h-4" />
              Novos Contactos Hoje
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-2xl font-bold">
                  {goals.novosContactos}/{goals.metaContactos}
                </span>
                {goals.atingiuContactos && (
                  <CheckCircle2 className="w-6 h-6 text-green-500" />
                )}
              </div>
              <Progress value={Math.min(contactosProgress, 100)} className="h-2" />
              <p className="text-xs text-muted-foreground">
                Meta Obrigatória: {goals.metaContactos} contactos/dia
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
