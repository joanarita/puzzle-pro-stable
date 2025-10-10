import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertTriangle, ArrowLeft, Sparkles } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

export default function Unauthorized() {
  const navigate = useNavigate();
  const { profile, signOut } = useAuth();

  const handleGoToDashboard = () => {
    if (profile) {
      navigate(`/${profile.role}`);
    } else {
      navigate('/auth');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-subtle p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-primary flex items-center justify-center shadow-glow">
            <Sparkles className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-foreground mb-2">Puzzle Pro</h1>
        </div>

        <Card className="backdrop-blur-sm bg-card/95 border-border shadow-elegant">
          <CardHeader className="text-center">
            <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-destructive/10 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-destructive" />
            </div>
            <CardTitle className="text-2xl text-destructive">Acesso Não Autorizado ✨</CardTitle>
            <CardDescription>
              Não tem permissão para aceder a esta área da plataforma.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-4 rounded-lg bg-muted/50 border border-border">
              <p className="text-sm text-muted-foreground text-center">
                Cada ambiente do Puzzle Pro é exclusivo para determinadas funções. 
                Verifique se está a aceder ao ambiente correto para o seu perfil.
              </p>
            </div>
            
            <div className="flex flex-col gap-2">
              <Button onClick={handleGoToDashboard} className="w-full">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Voltar ao Meu Dashboard
              </Button>
              
              <Button variant="outline" onClick={signOut} className="w-full">
                Logout
              </Button>
            </div>

            {profile && (
              <div className="text-center text-sm text-muted-foreground">
                Perfil atual: <span className="font-medium capitalize">{profile.role}</span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}