import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { UserPlus, Mail, User, Shield } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const formSchema = z.object({
  nome: z.string().min(2, "Nome deve ter pelo menos 2 caracteres"),
  email: z.string().email("Email inválido"),
  role: z.enum(["comercial", "kam", "coordenacao", "direcao"], {
    required_error: "Selecione um role",
  }),
});

interface CreateUserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreateUserDialog({ open, onOpenChange }: CreateUserDialogProps) {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      nome: "",
      email: "",
      role: "comercial",
    },
  });

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    try {
      setLoading(true);
      
      // Check if email already exists in profiles
      const { data: existingProfile, error: checkError } = await supabase
        .from('profiles')
        .select('email')
        .eq('email', values.email)
        .maybeSingle();

      if (checkError) throw checkError;

      if (existingProfile) {
        toast({
          variant: "destructive",
          title: "Email já registado",
          description: "Este email já está registado no sistema.",
        });
        return;
      }

      // Prepare the insert payload with explicit estado value
      const insertPayload = {
        email: values.email.trim().toLowerCase(),
        nome: values.nome.trim(),
        role: values.role,
        estado: 'pendente' // user_id will be null until user signs up
      };

      // Insert directly into profiles table (without creating Auth user)
      const { data: insertedProfile, error: profileError } = await supabase
        .from('profiles')
        .insert(insertPayload)
        .select()
        .single();

      if (profileError) {
        throw profileError;
      }

      toast({
        title: "Utilizador pré-aprovado com sucesso ✨",
        description: `${values.email} pode agora registar-se na plataforma`,
      });

      form.reset();
      onOpenChange(false);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Erro ao criar utilizador",
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const roleLabels = {
    comercial: "Comercial",
    kam: "KAM", 
    coordenacao: "Coordenação",
    direcao: "Direção",
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-gradient-primary text-white">
              <UserPlus className="w-5 h-5" />
            </div>
            Criar Novo Utilizador
          </DialogTitle>
          <DialogDescription>
            Pré-aprove um email para acesso à plataforma Puzzle Pro. O utilizador poderá registar-se normalmente.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="nome"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="flex items-center gap-2">
                    <User className="w-4 h-4" />
                    Nome Completo
                  </FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="Digite o nome completo" 
                      {...field} 
                      disabled={loading}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="flex items-center gap-2">
                    <Mail className="w-4 h-4" />
                    Email
                  </FormLabel>
                  <FormControl>
                    <Input 
                      type="email"
                      placeholder="exemplo@puzzle-energy.com" 
                      {...field} 
                      disabled={loading}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="role"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="flex items-center gap-2">
                    <Shield className="w-4 h-4" />
                    Perfil de Acesso
                  </FormLabel>
                  <Select 
                    onValueChange={field.onChange} 
                    defaultValue={field.value}
                    disabled={loading}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione o perfil" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {Object.entries(roleLabels).map(([value, label]) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="bg-accent-muted p-4 rounded-lg border border-accent/20">
              <div className="flex items-center gap-2 text-accent text-sm font-medium mb-2">
                <Shield className="w-4 h-4" />
                Pré-aprovação de Email
              </div>
              <p className="text-sm text-text-secondary font-medium">
                O utilizador poderá registar-se normalmente com este email, criando a sua própria password.
              </p>
            </div>

            <DialogFooter>
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => onOpenChange(false)}
                disabled={loading}
              >
                Cancelar
              </Button>
              <Button 
                type="submit" 
                disabled={loading}
                className="bg-gradient-primary hover:shadow-glow"
              >
                {loading ? "Pré-aprovando..." : "Pré-aprovar Email"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}