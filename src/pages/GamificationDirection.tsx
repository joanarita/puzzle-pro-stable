import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Puzzle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function GamificationDirection() {
  const { toast } = useToast();
  const [missions, setMissions] = useState<any[]>([]);
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [puzzlePieces, setPuzzlePieces] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Form states
  const [newMission, setNewMission] = useState({ title: "", reward: 0, segment: "B2C" });
  const [newCampaign, setNewCampaign] = useState({ name: "", desc: "", reward: 0 });

  async function loadData() {
    setLoading(true);

    // TODO: Implement missions, campaigns and puzzle pieces tables
    setMissions([]);
    setCampaigns([]);
    setPuzzlePieces([]);
    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  async function addMission() {
    if (!newMission.title.trim()) {
      toast({
        title: "Erro",
        description: "O título da missão é obrigatório",
        variant: "destructive",
      });
      return;
    }

    // TODO: Implement missions table
    toast({
      title: "Info",
      description: "Funcionalidade em desenvolvimento",
    });
  }

  async function addCampaign() {
    if (!newCampaign.name.trim()) {
      toast({
        title: "Erro",
        description: "O nome da campanha é obrigatório",
        variant: "destructive",
      });
      return;
    }

    // TODO: Implement campaigns table
    toast({
      title: "Info",
      description: "Funcionalidade em desenvolvimento",
    });
  }

  async function toggleMissionStatus(missionId: string) {
    // TODO: Implement missions table
    toast({
      title: "Info",
      description: "Funcionalidade em desenvolvimento",
    });
  }

  async function toggleCampaignStatus(campaignId: string, currentStatus: string) {
    // TODO: Implement campaigns table
    toast({
      title: "Info",
      description: "Funcionalidade em desenvolvimento",
    });
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-muted-foreground">A carregar...</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <h1 className="text-3xl font-bold">Gestão de Gamificação</h1>

      {/* Puzzle Global */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Puzzle className="w-5 h-5" /> Puzzle Global
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-10 gap-2">
          {puzzlePieces.length === 0 ? (
            <p className="col-span-10 text-center text-muted-foreground">Nenhuma peça de puzzle ainda</p>
          ) : (
              puzzlePieces.map((piece) => (
              <div
                key={piece.id}
                className="w-10 h-10 rounded-lg flex items-center justify-center text-xs font-bold text-white bg-primary"
                title={`Peça ${piece.piece_number} - ${piece.source}`}
              >
                {piece.piece_number}
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Gestão de Missões */}
      <Card>
        <CardHeader>
          <CardTitle>Gestão de Missões 🎯</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Input
              placeholder="Título da missão"
              value={newMission.title}
              onChange={(e) => setNewMission({ ...newMission, title: e.target.value })}
            />
            <Input
              type="number"
              placeholder="Recompensa (€)"
              value={newMission.reward || ""}
              onChange={(e) => setNewMission({ ...newMission, reward: Number(e.target.value) })}
              className="w-32"
            />
            <select
              value={newMission.segment}
              onChange={(e) => setNewMission({ ...newMission, segment: e.target.value })}
              className="flex h-10 w-28 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="B2C">B2C</option>
              <option value="B2B">B2B</option>
            </select>
            <Button onClick={addMission}>Criar Missão</Button>
          </div>

          <div className="space-y-2">
            {missions.length === 0 ? (
              <p className="text-center text-muted-foreground py-4">Nenhuma missão criada</p>
            ) : (
              missions.map((m) => (
                  <div key={m.id} className="border rounded-lg p-3 flex justify-between items-center">
                  <div>
                    <p className="font-semibold">{m.title || m.description}</p>
                    <p className="text-sm text-muted-foreground">
                      {m.reward_eur}€ | {m.segment} | {m.type}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => toggleMissionStatus(m.id)}
                  >
                    Remover
                  </Button>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Gestão de Campanhas */}
      <Card>
        <CardHeader>
          <CardTitle>Gestão de Campanhas 🚀</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Input
              placeholder="Nome da campanha"
              value={newCampaign.name}
              onChange={(e) => setNewCampaign({ ...newCampaign, name: e.target.value })}
            />
            <Input
              placeholder="Descrição"
              value={newCampaign.desc}
              onChange={(e) => setNewCampaign({ ...newCampaign, desc: e.target.value })}
            />
            <Input
              type="number"
              placeholder="Recompensa (€)"
              value={newCampaign.reward || ""}
              onChange={(e) => setNewCampaign({ ...newCampaign, reward: Number(e.target.value) })}
              className="w-32"
            />
            <Button onClick={addCampaign}>Criar Campanha</Button>
          </div>

          <div className="space-y-2">
            {campaigns.length === 0 ? (
              <p className="text-center text-muted-foreground py-4">Nenhuma campanha criada</p>
            ) : (
              campaigns.map((c) => (
                <div key={c.id} className="border rounded-lg p-3 flex justify-between items-center">
                  <div>
                    <p className="font-semibold">{c.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {c.description} | {c.status === "active" ? "✅ Ativa" : "⏸️ Pausada"}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant={c.status === "active" ? "destructive" : "default"}
                    onClick={() => toggleCampaignStatus(c.id, c.status)}
                  >
                    {c.status === "active" ? "Pausar" : "Ativar"}
                  </Button>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Parametrização de Comissões */}
      <Card>
        <CardHeader>
          <CardTitle>Modelos de Comissão e Partilha 💶</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Aqui a Direção ajusta escalões, percentagens de partilha e regras do modelo.
            (UI com edição direta das tabelas <code className="bg-muted px-1 rounded">commission_tiers</code> e{" "}
            <code className="bg-muted px-1 rounded">share_config</code>.)
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
