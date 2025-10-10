import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Sparkles, Trash2, Target } from "lucide-react";
import { usePremiumExtrasManagement, type CreateExtraData } from "@/hooks/usePremiumExtrasManagement";
import { Skeleton } from "@/components/ui/skeleton";

const metricOptions = [
  { value: "contratos", label: "Número de Contratos" },
  { value: "avaliacao", label: "Avaliação de Desempenho (%)" },
  { value: "campanhas", label: "Campanhas Ganhas" },
  { value: "mgm_conversoes", label: "Conversões MGM" },
  { value: "puzzle_completo", label: "Puzzle Completo" },
];

export function PremiumExtrasManagement() {
  const { extras, isLoading, createExtra, isCreating, toggleActive, deleteExtra } =
    usePremiumExtrasManagement();
  
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [formData, setFormData] = useState<CreateExtraData>({
    nome: "",
    descricao: "",
    tipo: "individual",
    metrica: "contratos",
    valor_objetivo: 0,
    percentagem: 0.05,
  });

  const handleCreate = () => {
    createExtra(formData);
    setIsCreateDialogOpen(false);
    setFormData({
      nome: "",
      descricao: "",
      tipo: "individual",
      metrica: "contratos",
      valor_objetivo: 0,
      percentagem: 0.05,
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[...Array(3)].map((_, i) => (
          <Skeleton key={i} className="h-32 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="border-primary/20 bg-gradient-to-br from-background to-primary/5">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-gradient-to-br from-primary to-primary-glow rounded-xl">
                <Sparkles className="h-6 w-6 text-white" />
              </div>
              <div>
                <CardTitle className="text-2xl text-text-primary">Extras do Clube Premium</CardTitle>
                <CardDescription className="text-text-secondary">
                  Configure regras para membros Premium atingirem até 35% de partilha
                </CardDescription>
              </div>
            </div>
            <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-gradient-primary">
                  <Plus className="h-4 w-4 mr-2" />
                  Criar Extra
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Criar Nova Regra de Extra</DialogTitle>
                  <DialogDescription>
                    Define uma meta que os membros Premium podem alcançar para aumentar a sua percentagem
                    de partilha (base 25% até máximo 35%)
                  </DialogDescription>
                </DialogHeader>
                
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="nome">Nome do Extra *</Label>
                    <Input
                      id="nome"
                      value={formData.nome}
                      onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                      placeholder="ex: Avaliação Excelente"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="descricao">Descrição</Label>
                    <Textarea
                      id="descricao"
                      value={formData.descricao}
                      onChange={(e) => setFormData({ ...formData, descricao: e.target.value })}
                      placeholder="Explica como alcançar este extra..."
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="tipo">Tipo</Label>
                      <Select
                        value={formData.tipo}
                        onValueChange={(value: any) => setFormData({ ...formData, tipo: value })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="individual">Individual</SelectItem>
                          <SelectItem value="loja">Por Loja</SelectItem>
                          <SelectItem value="global">Global</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="metrica">Métrica</Label>
                      <Select
                        value={formData.metrica}
                        onValueChange={(value) => setFormData({ ...formData, metrica: value })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {metricOptions.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="valor_objetivo">Valor Objetivo *</Label>
                      <Input
                        id="valor_objetivo"
                        type="number"
                        value={formData.valor_objetivo}
                        onChange={(e) => setFormData({ ...formData, valor_objetivo: parseFloat(e.target.value) })}
                        placeholder="ex: 80"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="percentagem">% Atribuída *</Label>
                      <Input
                        id="percentagem"
                        type="number"
                        step="0.01"
                        min="0.01"
                        max="0.10"
                        value={formData.percentagem}
                        onChange={(e) => setFormData({ ...formData, percentagem: parseFloat(e.target.value) })}
                        placeholder="ex: 0.05 (5%)"
                      />
                      <p className="text-xs text-muted-foreground">
                        Max 0.10 (10%)
                      </p>
                    </div>
                  </div>

                  <Button
                    onClick={handleCreate}
                    disabled={!formData.nome || formData.valor_objetivo <= 0 || isCreating}
                    className="w-full bg-gradient-primary"
                  >
                    {isCreating ? "A criar..." : "Criar Extra"}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
      </Card>

      {/* Extras List */}
      {extras && extras.length > 0 ? (
        <div className="grid gap-4">
          {extras.map((extra) => (
            <Card key={extra.id} className={extra.ativo ? "border-primary/20" : "opacity-40 bg-surface-2"}>
              <CardContent className="p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <Target className="h-5 w-5 text-primary" />
                      <h3 className="font-semibold text-lg">{extra.nome}</h3>
                      <Badge variant={extra.tipo === 'individual' ? 'default' : 'secondary'}>
                        {extra.tipo === 'individual' ? 'Individual' : extra.tipo === 'loja' ? 'Loja' : 'Global'}
                      </Badge>
                      <Badge className="bg-gradient-to-r from-yellow-500 to-amber-600 text-white">
                        +{(extra.percentagem * 100).toFixed(1)}%
                      </Badge>
                    </div>
                    
                    {extra.descricao && (
                      <p className="text-sm text-muted-foreground mb-3">{extra.descricao}</p>
                    )}
                    
                    <div className="flex items-center gap-4 text-sm">
                      <span className="font-medium text-text-primary">
                        Métrica: <span className="text-text-secondary capitalize">{extra.metrica.replace('_', ' ')}</span>
                      </span>
                      <span className="font-medium text-text-primary">
                        Objetivo: <span className="text-primary">{extra.valor_objetivo}</span>
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex flex-col items-center gap-2">
                      <span className="text-xs text-muted-foreground">Ativo</span>
                      <Switch
                        checked={extra.ativo}
                        onCheckedChange={(checked) => toggleActive(extra.id, checked)}
                      />
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        if (confirm(`Eliminar "${extra.nome}"? Esta ação não pode ser revertida.`)) {
                          deleteExtra(extra.id);
                        }
                      }}
                      className="text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="bg-surface-1">
          <CardContent className="py-12 text-center">
            <Sparkles className="h-12 w-12 mx-auto mb-4 text-text-tertiary" />
            <p className="text-text-secondary">
              Ainda não existem extras configurados. Cria a primeira regra para o Clube Premium.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
