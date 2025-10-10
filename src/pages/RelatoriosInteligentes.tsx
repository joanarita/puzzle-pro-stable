import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BarChart3, TrendingUp, Filter } from "lucide-react";
import { RelatoriosDinamicos } from "@/components/coordenacao/RelatoriosDinamicos";

export default function RelatoriosInteligentes() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background/95 to-accent/5 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <BarChart3 className="w-8 h-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold">Relatórios Inteligentes</h1>
            <p className="text-muted-foreground">Analytics e Insights de Performance</p>
          </div>
        </div>

        {/* Relatórios Dinâmicos */}
        <RelatoriosDinamicos />
      </div>
    </div>
  );
}
