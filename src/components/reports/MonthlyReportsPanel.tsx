import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FileText, Download, RefreshCw, Calendar, Users, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { motion } from "framer-motion";

interface MonthlyReport {
  id: string;
  periodo: string;
  tipo: string;
  loja_id: string | null;
  file_url_pdf: string | null;
  file_url_excel: string | null;
  metadata: any;
  created_at: string;
  sent_at: string | null;
  recipients: string[];
}

interface MonthlyReportsPanelProps {
  userRole: 'coordenacao' | 'direcao';
}

export function MonthlyReportsPanel({ userRole }: MonthlyReportsPanelProps) {
  const queryClient = useQueryClient();
  const [generatingPeriod, setGeneratingPeriod] = useState<string | null>(null);

  // Fetch reports
  const { data: reports, isLoading } = useQuery({
    queryKey: ['monthly-reports', userRole],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('relatorios_mensais')
        .select('*')
        .eq('tipo', userRole)
        .order('periodo', { ascending: false })
        .limit(12);

      if (error) throw error;
      return data as MonthlyReport[];
    },
  });

  // Generate report mutation
  const generateReport = useMutation({
    mutationFn: async (periodo: string) => {
      setGeneratingPeriod(periodo);
      const { data, error } = await supabase.functions.invoke('generate-monthly-report', {
        body: { 
          periodo, 
          tipo: userRole,
          loja_id: null 
        }
      });

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast.success('✨ Relatório gerado com sucesso!');
      queryClient.invalidateQueries({ queryKey: ['monthly-reports'] });
      setGeneratingPeriod(null);
    },
    onError: (error: any) => {
      console.error('Error generating report:', error);
      toast.error('Erro ao gerar relatório');
      setGeneratingPeriod(null);
    },
  });

  const handleGenerateReport = () => {
    const lastMonth = new Date();
    lastMonth.setMonth(lastMonth.getMonth() - 1);
    const periodo = lastMonth.toISOString().split('T')[0];
    generateReport.mutate(periodo);
  };

  const formatPeriod = (periodo: string) => {
    const date = new Date(periodo);
    return date.toLocaleDateString('pt-PT', { month: 'long', year: 'numeric' });
  };

  const getReportMetrics = (report: MonthlyReport) => {
    const metadata = report.metadata || {};
    return {
      totalContratos: metadata.resumo_global?.total_contratos || 0,
      totalPremium: metadata.clube_premium?.total_membros || 0,
      conquistas: metadata.conquistas || 0,
    };
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Relatórios Mensais
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex justify-center py-8">
            <RefreshCw className="h-6 w-6 animate-spin text-text-secondary" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Relatórios Mensais Automáticos
          </CardTitle>
          <Button
            onClick={handleGenerateReport}
            disabled={generatingPeriod !== null}
            className="gap-2"
          >
            {generatingPeriod ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" />
                A gerar...
              </>
            ) : (
              <>
                <RefreshCw className="h-4 w-4" />
                Gerar Relatório
              </>
            )}
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {reports && reports.length > 0 ? (
            reports.map((report, index) => {
              const metrics = getReportMetrics(report);
              return (
                <motion.div
                  key={report.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Card className="border-l-4 border-l-primary hover:shadow-md transition-shadow">
                    <CardContent className="pt-6">
                      <div className="flex items-start justify-between">
                        <div className="space-y-2 flex-1">
                          <div className="flex items-center gap-3">
                            <Calendar className="h-5 w-5 text-primary" />
                            <h3 className="font-semibold text-lg">
                              {formatPeriod(report.periodo)}
                            </h3>
                            {report.sent_at && (
                              <Badge variant="outline" className="gap-1">
                                <span className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
                                Enviado
                              </Badge>
                            )}
                          </div>

                          <div className="flex gap-6 mt-4">
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <TrendingUp className="h-4 w-4" />
                              <span>{metrics.totalContratos} contratos</span>
                            </div>
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <Users className="h-4 w-4" />
                              <span>{metrics.totalPremium} Premium</span>
                            </div>
                          </div>

                          {report.sent_at && report.recipients && report.recipients.length > 0 && (
                            <p className="text-xs text-muted-foreground mt-2">
                              Enviado para {report.recipients.length} destinatário(s) em{' '}
                              {new Date(report.sent_at).toLocaleDateString('pt-PT')}
                            </p>
                          )}
                        </div>

                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            className="gap-2"
                            disabled
                          >
                            <Download className="h-4 w-4" />
                            PDF
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="gap-2"
                            disabled
                          >
                            <Download className="h-4 w-4" />
                            Excel
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })
          ) : (
            <div className="text-center py-12 text-text-secondary">
              <FileText className="h-12 w-12 mx-auto mb-4 text-text-tertiary" />
              <p>Nenhum relatório disponível</p>
              <p className="text-sm mt-2">Clique em "Gerar Relatório" para criar o primeiro</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}