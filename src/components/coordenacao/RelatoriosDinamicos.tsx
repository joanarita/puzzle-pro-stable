import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { Download, Calendar, User, Filter, TrendingUp } from "lucide-react";
import { format, startOfMonth, endOfMonth, subMonths } from "date-fns";

const COLORS = ["#3b82f6", "#f59e0b", "#8b5cf6", "#10b981"];

export function RelatoriosDinamicos() {
  const [periodoFilter, setPeriodoFilter] = useState("mes-atual");
  const [comercialFilter, setComercialFilter] = useState("todos");

  // Fetch registos validados
  const { data: registos = [], isLoading } = useQuery({
    queryKey: ["registos-relatorios", periodoFilter],
    queryFn: async () => {
      let startDate = startOfMonth(new Date());
      let endDate = endOfMonth(new Date());

      if (periodoFilter === "mes-anterior") {
        startDate = startOfMonth(subMonths(new Date(), 1));
        endDate = endOfMonth(subMonths(new Date(), 1));
      } else if (periodoFilter === "ultimos-3-meses") {
        startDate = startOfMonth(subMonths(new Date(), 2));
      }

      const { data: registosData, error } = await supabase
        .from("registos_diarios")
        .select("*")
        .eq("status", "aprovado")
        .gte("data_registo", startDate.toISOString().split('T')[0])
        .lte("data_registo", endDate.toISOString().split('T')[0])
        .order("data_registo", { ascending: false });

      if (error) throw error;

      // Fetch user profiles
      const userIds = [...new Set(registosData.map(r => r.user_id))];
      const { data: profilesData } = await supabase
        .from("profiles")
        .select("user_id, nome, email")
        .in("user_id", userIds);

      return registosData.map(registo => ({
        ...registo,
        profiles: profilesData?.find(p => p.user_id === registo.user_id)
      }));
    },
  });

  // Fetch all comerciais for filter
  const { data: comerciais = [] } = useQuery({
    queryKey: ["comerciais-list"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("user_id, nome")
        .in("role", ["comercial", "kam"])
        .eq("estado", "ativo")
        .order("nome");

      if (error) throw error;
      return data;
    },
  });

  // Filter registos by comercial
  const filteredRegistos = comercialFilter === "todos"
    ? registos
    : registos.filter(r => r.user_id === comercialFilter);

  // Calculate stats
  const totalContratos = filteredRegistos.reduce((sum, r) =>
    sum + (r.contratos_energia || 0) + (r.contratos_gas || 0) + (r.contratos_solares || 0), 0);

  const totalAT = filteredRegistos.reduce((sum, r) => sum + (r.num_at || 0), 0);
  const totalPessoas = filteredRegistos.reduce((sum, r) => sum + (r.pessoas_atendidas || 0), 0);

  // Origem stats
  const origemData = [
    { name: "Direto", value: filteredRegistos.reduce((sum, r) => sum + (r.origem_direto || 0), 0) },
    { name: "MGM", value: filteredRegistos.reduce((sum, r) => sum + (r.origem_mgm || 0), 0) },
    { name: "Social", value: filteredRegistos.reduce((sum, r) => sum + (r.origem_parceiro_social || 0), 0) },
    { name: "Contrato", value: filteredRegistos.reduce((sum, r) => sum + (r.origem_parceiro_contrato || 0), 0) },
  ];

  // Contratos por tipo
  const contratosPorTipo = [
    { name: "Energia", value: filteredRegistos.reduce((sum, r) => sum + (r.contratos_energia || 0), 0) },
    { name: "Gás", value: filteredRegistos.reduce((sum, r) => sum + (r.contratos_gas || 0), 0) },
    { name: "Solares", value: filteredRegistos.reduce((sum, r) => sum + (r.contratos_solares || 0), 0) },
    { name: "AT", value: filteredRegistos.reduce((sum, r) => sum + (r.num_at || 0), 0) },
  ];

  // Export to CSV
  const exportToCSV = () => {
    const headers = ["Data", "Comercial", "Energia", "Gás", "AT", "Solares", "Pessoas", "Loja", "Direto", "MGM", "Social", "Contrato"];
    const rows = filteredRegistos.map(r => [
      format(new Date(r.data_registo), "dd/MM/yyyy"),
      r.profiles?.nome || "Desconhecido",
      r.contratos_energia || 0,
      r.contratos_gas || 0,
      r.num_at || 0,
      r.contratos_solares || 0,
      r.pessoas_atendidas || 0,
      r.loja_nome || "N/A",
      r.origem_direto || 0,
      r.origem_mgm || 0,
      r.origem_parceiro_social || 0,
      r.origem_parceiro_contrato || 0,
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map(row => row.join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `relatorio_${format(new Date(), "yyyy-MM-dd")}.csv`;
    link.click();
  };

  return (
    <div className="space-y-6">
      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5 text-primary" />
            Filtros
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <label className="text-sm font-medium mb-2 block">Período</label>
              <Select value={periodoFilter} onValueChange={setPeriodoFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="mes-atual">Mês Atual</SelectItem>
                  <SelectItem value="mes-anterior">Mês Anterior</SelectItem>
                  <SelectItem value="ultimos-3-meses">Últimos 3 Meses</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Comercial</label>
              <Select value={comercialFilter} onValueChange={setComercialFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos</SelectItem>
                  {comerciais.map(c => (
                    <SelectItem key={c.user_id} value={c.user_id}>
                      {c.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end">
              <Button onClick={exportToCSV} className="w-full">
                <Download className="mr-2 h-4 w-4" />
                Exportar CSV
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-green-500" />
              Total Contratos
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalContratos}</div>
            <p className="text-xs text-muted-foreground mt-1">Energia + Gás + Solares</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Total AT</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalAT}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Pessoas Atendidas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalPessoas}</div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Contratos por Tipo</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={contratosPorTipo}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="value" fill="#3b82f6" name="Quantidade" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Origem dos Contratos</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={origemData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={(entry) => `${entry.name}: ${entry.value}`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {origemData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
