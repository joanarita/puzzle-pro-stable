import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Brain } from "lucide-react";

export default function IAAssistant() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background/95 to-accent/5 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center gap-3 mb-6">
          <Brain className="w-8 h-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold">IA Assistant</h1>
            <p className="text-muted-foreground">Assistente Inteligente com IA</p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>IA Assistant</CardTitle>
            <CardDescription>
              Módulo em construção - Assistente com Inteligência Artificial
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              Esta funcionalidade estará disponível em breve.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
