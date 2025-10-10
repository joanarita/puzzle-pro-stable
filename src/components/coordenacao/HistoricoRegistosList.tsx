import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useRegistosHistorico } from "@/hooks/useRegistosHistorico";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { FileText, Users, Briefcase, Building2, Calendar } from "lucide-react";

const tipoRegistoIcons: Record<string, any> = {
  contrato: FileText,
  b2b: Briefcase,
  mgm: Users,
  registo_diario: Calendar,
  b2c_task: FileText,
  parceiro_social: Building2,
};

const tipoRegistoLabels: Record<string, string> = {
  contrato: "Contrato B2B",
  b2b: "Parceiro B2B",
  mgm: "Contacto MGM",
  registo_diario: "Registo Diário",
  b2c_task: "Tarefa B2C",
  parceiro_social: "Parceiro Social",
};

const tipoRegistoColors: Record<string, string> = {
  contrato: "bg-blue-500",
  b2b: "bg-purple-500",
  mgm: "bg-green-500",
  registo_diario: "bg-orange-500",
  b2c_task: "bg-pink-500",
  parceiro_social: "bg-teal-500",
};

export const HistoricoRegistosList = () => {
  const [tipoFilter, setTipoFilter] = useState<string>("todos");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");

  const { historico, isLoading } = useRegistosHistorico({
    tipo_registo: tipoFilter === "todos" ? undefined : tipoFilter,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
  });

  const getRegistoDetails = (registo: any) => {
    const dados = registo.dados_json;
    switch (registo.tipo_registo) {
      case "contrato":
        return `${dados.nome_empresa || "Cliente Direto"} - ${dados.cma_kwh || 0} kWh`;
      case "b2b":
        return `${dados.nome || "Parceiro"} - ${dados.setor || "N/A"}`;
      case "mgm":
        return `${dados.nome || "Contacto"} - ${dados.telefone || "N/A"}`;
      case "registo_diario":
        return `${dados.contratos_feitos || 0} contratos - ${dados.total_pontos || 0} pontos`;
      case "b2c_task":
        return dados.descricao || "Tarefa";
      default:
        return "Detalhes indisponíveis";
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-96 mt-2" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-96 w-full" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="h-6 w-6" />
          Histórico de Registos
        </CardTitle>
        <CardDescription>
          Cronologia de todos os registos efetuados no sistema
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Filters */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label>Tipo de Registo</Label>
            <Select value={tipoFilter} onValueChange={setTipoFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Todos os tipos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os tipos</SelectItem>
                <SelectItem value="contrato">Contratos B2B</SelectItem>
                <SelectItem value="b2b">Parceiros B2B</SelectItem>
                <SelectItem value="mgm">Contactos MGM</SelectItem>
                <SelectItem value="registo_diario">Registos Diários</SelectItem>
                <SelectItem value="b2c_task">Tarefas B2C</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Data Início</Label>
            <Input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label>Data Fim</Label>
            <Input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
        </div>

        {/* Table */}
        {historico.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>Nenhum registo encontrado com os filtros aplicados.</p>
          </div>
        ) : (
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data/Hora</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Utilizador</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Detalhes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {historico.map((registo) => {
                  const Icon = tipoRegistoIcons[registo.tipo_registo] || FileText;
                  return (
                    <TableRow key={registo.id}>
                      <TableCell className="font-mono text-sm">
                        {format(new Date(registo.data_registo), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                      </TableCell>
                      <TableCell>
                        <Badge 
                          variant="outline" 
                          className={`${tipoRegistoColors[registo.tipo_registo]} text-white border-0`}
                        >
                          <Icon className="h-3 w-3 mr-1" />
                          {tipoRegistoLabels[registo.tipo_registo] || registo.tipo_registo}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {registo.profiles?.nome || registo.profiles?.email || "Desconhecido"}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="capitalize">
                          {registo.role}
                        </Badge>
                      </TableCell>
                      <TableCell className="max-w-md truncate">
                        {getRegistoDetails(registo)}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
