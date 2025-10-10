import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Sparkles } from 'lucide-react';

interface Loja {
  id: string;
  nome: string;
}

export default function Auth() {
  const [isLoading, setIsLoading] = useState(false);
  const [loginData, setLoginData] = useState({ email: '', password: '' });
  const [signupData, setSignupData] = useState({ email: '', password: '', role: '', storeId: '' });
  const [lojas, setLojas] = useState<Loja[]>([]);
  const { signIn, signUp, user, profile } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  // Carregar lojas ao montar o componente
  useEffect(() => {
    const fetchLojas = async () => {
      const { data, error } = await supabase
        .from('lojas')
        .select('id, nome')
        .eq('estado', 'ativo')
        .order('nome');
      
      if (error) {
        console.error('Erro ao carregar lojas:', error);
        return;
      }
      
      setLojas(data || []);
    };
    
    fetchLojas();
  }, []);

  useEffect(() => {
    // Redirect to appropriate dashboard if already logged in
    console.log('🔄 Auth useEffect triggered');
    console.log('👤 User:', user?.id);
    console.log('👤 Profile:', profile);
    console.log('👤 Profile Role:', profile?.role);
    
    if (user && profile) {
      const targetRoute = `/${profile.role}`;
      console.log('🎯 Redirecting to:', targetRoute);
      navigate(targetRoute);
    } else if (user && !profile) {
      console.log('⏳ User exists but profile not loaded yet');
    } else {
      console.log('🚫 No user or profile found');
    }
  }, [user, profile, navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    const { error } = await signIn(loginData.email, loginData.password);
    
    if (!error) {
      // Navigation will be handled by the useEffect above
    }
    
    setIsLoading(false);
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validar se loja é obrigatória para Comercial
    if (signupData.role === 'comercial' && !signupData.storeId) {
      toast({
        variant: 'destructive',
        title: 'Loja Obrigatória',
        description: '⚠️ É obrigatório escolher uma loja para a função de Comercial.',
      });
      return;
    }
    
    setIsLoading(true);
    
    const { error } = await signUp(
      signupData.email, 
      signupData.password, 
      signupData.role,
      signupData.role === 'comercial' ? signupData.storeId : undefined
    );
    
    setIsLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-subtle p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-primary flex items-center justify-center shadow-glow">
            <Sparkles className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-foreground mb-2">Puzzle Pro</h1>
          <p className="text-muted-foreground">
            ✨ <strong>Encante-se</strong> com cada conquista!
          </p>
        </div>

        <Card className="backdrop-blur-sm bg-card/95 border-border shadow-elegant">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">Acesso à Plataforma</CardTitle>
            <CardDescription>
              🚀 Cada acesso é o início de uma conquista! Entre na sua jornada de sucesso.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="login" className="w-full">
              <TabsList className="grid w-full grid-cols-2 bg-muted/50">
                <TabsTrigger value="login" className="data-[state=active]:bg-gradient-primary data-[state=active]:text-white">
                  🎯 Entrar
                </TabsTrigger>
                <TabsTrigger value="signup" className="data-[state=active]:bg-gradient-success data-[state=active]:text-white">
                  ⭐ Registar
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="login">
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="seu@email.com"
                      value={loginData.email}
                      onChange={(e) => setLoginData({ ...loginData, email: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="password">Password</Label>
                    <Input
                      id="password"
                      type="password"
                      placeholder="••••••••"
                      value={loginData.password}
                      onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                      required
                    />
                  </div>
                  <Button type="submit" className="w-full bg-gradient-primary hover:shadow-glow" disabled={isLoading}>
                    {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    🎯 Iniciar Jornada
                  </Button>
                </form>
              </TabsContent>
              
              <TabsContent value="signup">
                <form onSubmit={handleSignup} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="signup-email">Email</Label>
                    <Input
                      id="signup-email"
                      type="email"
                      placeholder="seu@email.com"
                      value={signupData.email}
                      onChange={(e) => setSignupData({ ...signupData, email: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-password">Password</Label>
                    <Input
                      id="signup-password"
                      type="password"
                      placeholder="••••••••"
                      value={signupData.password}
                      onChange={(e) => setSignupData({ ...signupData, password: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="role">Função</Label>
                    <Select 
                      value={signupData.role} 
                      onValueChange={(value) => setSignupData({ ...signupData, role: value, storeId: '' })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione sua função" />
                      </SelectTrigger>
                      <SelectContent className="bg-card z-50">
                        <SelectItem value="comercial">Comercial</SelectItem>
                        <SelectItem value="kam">KAM</SelectItem>
                        <SelectItem value="coordenacao">Coordenação</SelectItem>
                        <SelectItem value="direcao">Direção</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {signupData.role === 'comercial' && (
                    <div className="space-y-2">
                      <Label htmlFor="store">Loja *</Label>
                      <Select 
                        value={signupData.storeId} 
                        onValueChange={(value) => setSignupData({ ...signupData, storeId: value })}
                        required
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione a loja" />
                        </SelectTrigger>
                        <SelectContent className="bg-card z-50">
                          {lojas.map((loja) => (
                            <SelectItem key={loja.id} value={loja.id}>
                              {loja.nome}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <p className="text-xs text-muted-foreground">
                        🏪 A loja é obrigatória para Comerciais
                      </p>
                    </div>
                  )}

                  <Button 
                    type="submit" 
                    className="w-full bg-gradient-success hover:shadow-glow" 
                    disabled={isLoading || !signupData.role || (signupData.role === 'comercial' && !signupData.storeId)}
                  >
                    {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    ✨ Começar Aventura
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}