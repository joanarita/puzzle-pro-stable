import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TrendingUp, Download, Users, Network, PieChart, BarChart3, TrendingDown } from "lucide-react";
import { useGlobalReports } from "@/hooks/useGlobalReports";
import { LineChart, Line, BarChart, Bar, PieChart as RechartsPieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";

const COLORS = ['hsl(var(--primary))', 'hsl(var(--secondary))', 'hsl(var(--accent))', 'hsl(var(--muted))'];

export default function RelatoriosGlobais() {
  const [dateRange, setDateRange] = useState({
    startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
  });

  const { data: reportData, isLoading } = useGlobalReports(dateRange.startDate, dateRange.endDate);

  const exportToCSV = () => {
    if (!reportData) return;
    
    const csv = [
      ['Relatório Global - Puzzle Pro'],
      ['Período', `${dateRange.startDate} a ${dateRange.endDate}`],
      [''],
      ['Contratos por Origem'],
      ['Direto', reportData.contractsByOrigin.direto],
      ['MGM', reportData.contractsByOrigin.mgm],
      ['Social', reportData.contractsByOrigin.social],
      ['Contrato', reportData.contractsByOrigin.contrato],
      [''],
      ['Top 5 Comerciais'],
      ...reportData.topPerformers.comerciais.map(c => [c.nome, c.contracts]),
      [''],
      ['Top 5 KAMs'],
      ...reportData.topPerformers.kams.map(k => [k.nome, k.contracts]),
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `relatorio-global-${dateRange.startDate}-${dateRange.endDate}.csv`;
    a.click();
  };

  const contractsByOriginData = reportData ? [
    { name: 'Direto', value: reportData.contractsByOrigin.direto },
    { name: 'MGM', value: reportData.contractsByOrigin.mgm },
    { name: 'Social', value: reportData.contractsByOrigin.social },
    { name: 'Contrato', value: reportData.contractsByOrigin.contrato },
  ] : [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background/95 to-accent/5 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <TrendingUp className="w-8 h-8 text-primary" />
            <div>
              <h1 className="text-3xl font-bold">Relatórios Globais</h1>
              <p className="text-muted-foreground">Visão Global de Performance Empresarial</p>
            </div>
          </div>
          <Button onClick={exportToCSV} disabled={isLoading}>
            <Download className="w-4 h-4 mr-2" />
            Exportar CSV
          </Button>
        </div>

        {/* Filtros de Data */}
        <Card>
          <CardHeader>
            <CardTitle>Período de Análise</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Data Início</Label>
                <Input
                  type="date"
                  value={dateRange.startDate}
                  onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
                />
              </div>
              <div>
                <Label>Data Fim</Label>
                <Input
                  type="date"
                  value={dateRange.endDate}
                  onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* KPIs Principais */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Contratos</CardTitle>
              <TrendingUp className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{reportData?.totalContracts || 0}</div>
              <p className="text-xs text-muted-foreground">No período selecionado</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Rede MGM Total</CardTitle>
              <Network className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{reportData?.mgmNetwork.total || 0}</div>
              <p className="text-xs text-muted-foreground">{reportData?.mgmNetwork.active || 0} ativos</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Puzzle Completo</CardTitle>
              <Users className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{reportData?.puzzleProgress.completed || 0}</div>
              <p className="text-xs text-muted-foreground">{reportData?.puzzleProgress.inProgress || 0} em progresso</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Contratos MGM</CardTitle>
              <PieChart className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{reportData?.contractsByOrigin.mgm || 0}</div>
              <p className="text-xs text-muted-foreground">
                {reportData ? Math.round((reportData.contractsByOrigin.mgm / reportData.totalContracts) * 100) : 0}% do total
              </p>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList>
            <TabsTrigger value="overview">Visão Geral</TabsTrigger>
            <TabsTrigger value="evolution">Evolução Mensal</TabsTrigger>
            <TabsTrigger value="performers">Top Performers</TabsTrigger>
            <TabsTrigger value="mgm">Rede MGM</TabsTrigger>
          </TabsList>

          {/* VISÃO GERAL */}
          <TabsContent value="overview" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle>Contratos por Origem</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <RechartsPieChart>
                      <Pie
                        data={contractsByOriginData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {contractsByOriginData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </RechartsPieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Distribuição de Contratos</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={contractsByOriginData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="value" fill="hsl(var(--primary))" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* EVOLUÇÃO MENSAL */}
          <TabsContent value="evolution" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Evolução Mensal de Contratos</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <LineChart data={reportData?.monthlyEvolution || []}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="contracts" stroke="hsl(var(--primary))" name="Contratos" />
                    <Line type="monotone" dataKey="revenue" stroke="hsl(var(--secondary))" name="Receita Estimada (€)" />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TOP PERFORMERS */}
          <TabsContent value="performers" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle>Top 5 Comerciais</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {reportData?.topPerformers.comerciais.map((comercial, index) => (
                      <div key={comercial.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center font-bold">
                            {index + 1}
                          </div>
                          <span className="font-medium">{comercial.nome}</span>
                        </div>
                        <span className="font-bold text-primary">{comercial.contracts} contratos</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Top 5 KAMs</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {reportData?.topPerformers.kams.map((kam, index) => (
                      <div key={kam.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-secondary/10 flex items-center justify-center font-bold">
                            {index + 1}
                          </div>
                          <span className="font-medium">{kam.nome}</span>
                        </div>
                        <span className="font-bold text-secondary">{kam.contracts} contratos</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* REDE MGM */}
          <TabsContent value="mgm" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle>Estatísticas da Rede MGM</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-between items-center p-3 border rounded-lg">
                    <span className="text-muted-foreground">Total de Contactos</span>
                    <span className="text-2xl font-bold">{reportData?.mgmNetwork.total || 0}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 border rounded-lg">
                    <span className="text-muted-foreground">Contactos Ativos</span>
                    <span className="text-2xl font-bold text-green-500">{reportData?.mgmNetwork.active || 0}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 border rounded-lg">
                    <span className="text-muted-foreground">Piramidais</span>
                    <span className="text-2xl font-bold">{reportData?.mgmNetwork.pyramidal || 0}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 border rounded-lg">
                    <span className="text-muted-foreground">Herança</span>
                    <span className="text-2xl font-bold">{reportData?.mgmNetwork.inheritance || 0}</span>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Modelo de Partilha - Simulação</CardTitle>
                  <CardDescription>Comparação: Atual vs Premium (35%)</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="p-4 border rounded-lg bg-muted/20">
                    <p className="text-sm text-muted-foreground mb-2">Receita Estimada (Atual)</p>
                    <p className="text-3xl font-bold">
                      {Math.round((reportData?.totalContracts || 0) * 50 * 0.25)}€
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">Base: 25%</p>
                  </div>
                  <div className="p-4 border rounded-lg bg-primary/10">
                    <p className="text-sm text-muted-foreground mb-2">Receita Premium (35%)</p>
                    <p className="text-3xl font-bold text-primary">
                      {Math.round((reportData?.totalContracts || 0) * 50 * 0.35)}€
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Ganho potencial: +{Math.round((reportData?.totalContracts || 0) * 50 * 0.10)}€
                    </p>
                  </div>
                  <div className="text-center text-sm text-muted-foreground">
                    💡 Ativa o modelo premium para aumentar os teus ganhos!
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
