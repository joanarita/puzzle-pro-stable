import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useConsolidatedReports } from '@/hooks/useConsolidatedReports';
import { 
  FileText, 
  Download, 
  TrendingUp, 
  DollarSign, 
  BarChart3,
  Calendar,
  FileSpreadsheet,
  History,
  Loader2
} from 'lucide-react';
import { useState } from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export default function ConsolidatedReports() {
  const { 
    loading, 
    b2cMetrics, 
    b2bMetrics, 
    reportHistory,
    generateReport,
    exportToExcel,
    exportToPDF
  } = useConsolidatedReports();

  const [selectedPeriod, setSelectedPeriod] = useState('mensal');

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <FileText className="w-8 h-8 text-primary" />
        <div>
          <h1 className="text-3xl font-bold">Relatórios Consolidados</h1>
          <p className="text-muted-foreground">
            Gestão e análise completa de performance
          </p>
        </div>
      </div>

      <Tabs defaultValue="b2c-mgm" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="b2c-mgm">B2C + Rede MGM</TabsTrigger>
          <TabsTrigger value="b2b">B2B</TabsTrigger>
          <TabsTrigger value="financeiro">Financeiros</TabsTrigger>
          <TabsTrigger value="historico">Histórico</TabsTrigger>
        </TabsList>

        {/* B2C + Rede MGM Tab */}
        <TabsContent value="b2c-mgm" className="space-y-6">
          {/* Period Selector */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <Calendar className="w-5 h-5 text-muted-foreground" />
                <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
                  <SelectTrigger className="w-48">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="diario">Diário</SelectItem>
                    <SelectItem value="semanal">Semanal</SelectItem>
                    <SelectItem value="mensal">Mensal</SelectItem>
                  </SelectContent>
                </Select>
                <Button onClick={() => generateReport('B2C', selectedPeriod)}>
                  Gerar Relatório
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Metrics Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <Card>
              <CardContent className="pt-6">
                <div className="text-center">
                  <BarChart3 className="w-8 h-8 text-cyan-400 mx-auto mb-2" />
                  <p className="text-3xl font-bold">{b2cMetrics.totalContratos}</p>
                  <p className="text-sm text-muted-foreground">Total Contratos</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="text-center">
                  <DollarSign className="w-8 h-8 text-green-400 mx-auto mb-2" />
                  <p className="text-3xl font-bold">€{b2cMetrics.totalReceitaMensal.toFixed(0)}</p>
                  <p className="text-sm text-muted-foreground">Receita Mensal</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="text-center">
                  <TrendingUp className="w-8 h-8 text-purple-400 mx-auto mb-2" />
                  <p className="text-3xl font-bold">{b2cMetrics.margemLucro.toFixed(1)}%</p>
                  <p className="text-sm text-muted-foreground">Margem de Lucro</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="text-center">
                  <Calendar className="w-8 h-8 text-orange-400 mx-auto mb-2" />
                  <p className="text-3xl font-bold">+{b2cMetrics.evolucaoMensal.toFixed(1)}%</p>
                  <p className="text-sm text-muted-foreground">Evolução Mensal</p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Export Options */}
          <Card>
            <CardHeader>
              <CardTitle>Exportar Relatório</CardTitle>
              <CardDescription>
                Escolha o formato de exportação desejado
              </CardDescription>
            </CardHeader>
            <CardContent className="flex gap-4">
              <Button 
                variant="outline" 
                onClick={() => exportToPDF('B2C')}
                className="flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                Exportar PDF
              </Button>
              <Button 
                variant="outline" 
                onClick={() => exportToExcel('B2C')}
                className="flex items-center gap-2"
              >
                <FileSpreadsheet className="w-4 h-4" />
                Exportar Excel
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* B2B Tab */}
        <TabsContent value="b2b" className="space-y-6">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <Calendar className="w-5 h-5 text-muted-foreground" />
                <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
                  <SelectTrigger className="w-48">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="semanal">Semanal</SelectItem>
                    <SelectItem value="mensal">Mensal</SelectItem>
                    <SelectItem value="trimestral">Trimestral</SelectItem>
                  </SelectContent>
                </Select>
                <Button onClick={() => generateReport('B2B', selectedPeriod)}>
                  Gerar Relatório
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* B2B Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <Card>
              <CardContent className="pt-6">
                <div className="text-center">
                  <BarChart3 className="w-8 h-8 text-orange-400 mx-auto mb-2" />
                  <p className="text-3xl font-bold">{b2bMetrics.totalContratos}</p>
                  <p className="text-sm text-muted-foreground">Contratos Fechados</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="text-center">
                  <DollarSign className="w-8 h-8 text-green-400 mx-auto mb-2" />
                  <p className="text-3xl font-bold">€{b2bMetrics.totalReceitaMensal.toFixed(0)}</p>
                  <p className="text-sm text-muted-foreground">Comissões Geradas</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="text-center">
                  <TrendingUp className="w-8 h-8 text-purple-400 mx-auto mb-2" />
                  <p className="text-3xl font-bold">{b2bMetrics.margemLucro.toFixed(0)}%</p>
                  <p className="text-sm text-muted-foreground">Margem Média</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="text-center">
                  <Calendar className="w-8 h-8 text-blue-400 mx-auto mb-2" />
                  <p className="text-3xl font-bold">+{b2bMetrics.evolucaoMensal.toFixed(1)}%</p>
                  <p className="text-sm text-muted-foreground">Crescimento</p>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Exportar Relatório B2B</CardTitle>
            </CardHeader>
            <CardContent className="flex gap-4">
              <Button 
                variant="outline" 
                onClick={() => exportToPDF('B2B')}
                className="flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                Exportar PDF
              </Button>
              <Button 
                variant="outline" 
                onClick={() => exportToExcel('B2B')}
                className="flex items-center gap-2"
              >
                <FileSpreadsheet className="w-4 h-4" />
                Exportar Excel
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Financial Tab */}
        <TabsContent value="financeiro" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Receita Total</CardTitle>
                <CardDescription>B2C + B2B combinados</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-4xl font-bold text-green-400">
                  €{(b2cMetrics.totalReceitaMensal + b2bMetrics.totalReceitaMensal).toFixed(0)}
                </p>
                <p className="text-sm text-muted-foreground mt-2">
                  B2C: €{b2cMetrics.totalReceitaMensal.toFixed(0)} | B2B: €{b2bMetrics.totalReceitaMensal.toFixed(0)}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Custos Totais</CardTitle>
                <CardDescription>Operacionais mensais</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-4xl font-bold text-red-400">
                  €{(b2cMetrics.custosTotais + b2bMetrics.custosTotais).toFixed(0)}
                </p>
                <p className="text-sm text-muted-foreground mt-2">
                  B2C: €{b2cMetrics.custosTotais.toFixed(0)} | B2B: €{b2bMetrics.custosTotais.toFixed(0)}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Lucro Líquido</CardTitle>
                <CardDescription>Margem consolidada</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-4xl font-bold text-cyan-400">
                  €{((b2cMetrics.totalReceitaMensal + b2bMetrics.totalReceitaMensal) - 
                    (b2cMetrics.custosTotais + b2bMetrics.custosTotais)).toFixed(0)}
                </p>
                <p className="text-sm text-muted-foreground mt-2">
                  Margem: {(((b2cMetrics.totalReceitaMensal + b2bMetrics.totalReceitaMensal) - 
                    (b2cMetrics.custosTotais + b2bMetrics.custosTotais)) / 
                    (b2cMetrics.totalReceitaMensal + b2bMetrics.totalReceitaMensal) * 100).toFixed(1)}%
                </p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Exportar Relatório Financeiro</CardTitle>
            </CardHeader>
            <CardContent className="flex gap-4">
              <Button 
                variant="outline" 
                onClick={() => exportToPDF('Financeiro')}
                className="flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                Exportar PDF
              </Button>
              <Button 
                variant="outline" 
                onClick={() => exportToExcel('Financeiro')}
                className="flex items-center gap-2"
              >
                <FileSpreadsheet className="w-4 h-4" />
                Exportar Excel
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* History Tab */}
        <TabsContent value="historico" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="w-5 h-5" />
                Histórico de Relatórios
              </CardTitle>
              <CardDescription>
                Relatórios gerados anteriormente
              </CardDescription>
            </CardHeader>
            <CardContent>
              {reportHistory.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">
                  Nenhum relatório gerado ainda
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Período</TableHead>
                      <TableHead>Data de Geração</TableHead>
                      <TableHead>Gerado Por</TableHead>
                      <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {reportHistory.map((report) => (
                      <TableRow key={report.id}>
                        <TableCell>
                          <Badge>{report.tipo}</Badge>
                        </TableCell>
                        <TableCell>{report.periodo}</TableCell>
                        <TableCell>
                          {format(new Date(report.gerado_em), 'dd/MM/yyyy HH:mm', { locale: ptBR })}
                        </TableCell>
                        <TableCell>{report.gerado_por}</TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="sm">
                            <Download className="w-4 h-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
