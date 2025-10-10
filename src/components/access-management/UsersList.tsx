import { useState, useEffect } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { 
  Edit, 
  Trash2, 
  MoreHorizontal, 
  UserCheck, 
  UserX, 
  Eye, 
  Shield,
  RefreshCw
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { EditUserDialog } from "./EditUserDialog";
import { Skeleton } from "@/components/ui/skeleton";

interface User {
  id: string;
  nome: string | null;
  email: string;
  role: string;
  estado: string;
  ultimo_login: string | null;
  created_at: string;
}

interface UsersListProps {
  searchTerm: string;
  onSelectUser: (userId: string) => void;
}

export function UsersList({ searchTerm, onSelectUser }: UsersListProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteUserId, setDeleteUserId] = useState<string | null>(null);
  const [editUser, setEditUser] = useState<User | null>(null);
  const { toast } = useToast();

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('profiles')
        .select('id, nome, email, role, estado, ultimo_login, created_at')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setUsers(data || []);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Erro ao carregar utilizadores",
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const filteredUsers = users.filter(user =>
    user.nome?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.role.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleToggleStatus = async (userId: string, currentStatus: string) => {
    try {
      // Utilizadores 'pendente' não podem ter estado alterado manualmente
      if (currentStatus === 'pendente') {
        toast({
          variant: "destructive",
          title: "Ação não permitida",
          description: "Utilizadores pendentes só ficam ativos após primeiro login.",
        });
        return;
      }

      const newStatus = currentStatus === 'ativo' ? 'inativo' : 'ativo';
      const { error } = await supabase
        .from('profiles')
        .update({ estado: newStatus })
        .eq('id', userId);

      if (error) throw error;

      toast({
        title: newStatus === 'ativo' ? "Conta reativada! ✨" : "Conta colocada em pausa 🛑",
        description: newStatus === 'ativo' 
          ? "O explorador está novamente ativo na plataforma!" 
          : "A conta pode ser reativada a qualquer momento.",
      });

      fetchUsers();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Erro ao alterar estado",
        description: error.message,
      });
    }
  };

  const handleDeleteUser = async () => {
    if (!deleteUserId) return;

    try {
      const { error } = await supabase
        .from('profiles')
        .delete()
        .eq('id', deleteUserId);

      if (error) throw error;

      toast({
        title: "Utilizador removido ✨",
        description: "O explorador foi removido da plataforma com sucesso.",
      });

      fetchUsers();
      setDeleteUserId(null);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Erro ao remover utilizador",
        description: error.message,
      });
    }
  };

  const getRoleBadge = (role: string) => {
    const roleColors = {
      comercial: "bg-gradient-primary text-white",
      kam: "bg-gradient-accent text-white",
      coordenacao: "bg-gradient-success text-white",
      direcao: "bg-destructive text-destructive-foreground"
    };

    const roleLabels = {
      comercial: "Comercial",
      kam: "KAM",
      coordenacao: "Coordenação",
      direcao: "Direção"
    };

    return (
      <Badge className={roleColors[role as keyof typeof roleColors] || "bg-secondary"}>
        {roleLabels[role as keyof typeof roleLabels] || role}
      </Badge>
    );
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ativo':
        return (
          <Badge variant="secondary" className="bg-success-muted text-success">
            <UserCheck className="w-3 h-3 mr-1" />
            Ativo
          </Badge>
        );
      case 'inativo':
        return (
          <Badge variant="secondary" className="bg-warning-muted text-warning">
            <UserX className="w-3 h-3 mr-1" />
            Inativo
          </Badge>
        );
      case 'pendente':
        return (
          <Badge variant="outline" className="border-accent text-accent">
            <Shield className="w-3 h-3 mr-1" />
            Pendente
          </Badge>
        );
      default:
        return (
          <Badge variant="secondary">
            {status}
          </Badge>
        );
    }
  };

  if (loading) {
    return (
      <div className="space-y-3">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="flex items-center space-x-4">
            <Skeleton className="h-10 w-10 rounded-full" />
            <div className="space-y-2 flex-1">
              <Skeleton className="h-4 w-[250px]" />
              <Skeleton className="h-4 w-[200px]" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <>
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <p className="text-text-secondary font-medium">
            {filteredUsers.length} utilizador{filteredUsers.length !== 1 ? 'es' : ''} encontrado{filteredUsers.length !== 1 ? 's' : ''}
          </p>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={fetchUsers}
            className="gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Atualizar
          </Button>
        </div>

        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Último Login</TableHead>
                <TableHead className="w-[100px]">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredUsers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-text-secondary font-medium">
                    Nenhum utilizador encontrado
                  </TableCell>
                </TableRow>
              ) : (
                filteredUsers.map((user) => (
                  <TableRow key={user.id} className="hover:bg-muted/50">
                    <TableCell className="font-medium">
                      {user.nome || 'Nome não definido'}
                    </TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell>{getRoleBadge(user.role)}</TableCell>
                    <TableCell>{getStatusBadge(user.estado)}</TableCell>
                    <TableCell>
                      {user.ultimo_login 
                        ? format(new Date(user.ultimo_login), "dd/MM/yyyy HH:mm", { locale: ptBR })
                        : "Nunca"
                      }
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm">
                            <MoreHorizontal className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          <DropdownMenuItem onClick={() => setEditUser(user)}>
                            <Edit className="w-4 h-4 mr-2" />
                            Editar
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => onSelectUser(user.id)}>
                            <Eye className="w-4 h-4 mr-2" />
                            Ver Histórico
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem 
                            onClick={() => handleToggleStatus(user.id, user.estado)}
                            disabled={user.estado === 'pendente'}
                          >
                            {user.estado === 'ativo' ? (
                              <>
                                <UserX className="w-4 h-4 mr-2" />
                                Desativar
                              </>
                            ) : user.estado === 'inativo' ? (
                              <>
                                <UserCheck className="w-4 h-4 mr-2" />
                                Ativar
                              </>
                            ) : (
                              <>
                                <Shield className="w-4 h-4 mr-2" />
                                Aguarda Registo
                              </>
                            )}
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem 
                            onClick={() => setDeleteUserId(user.id)}
                            className="text-destructive focus:text-destructive"
                          >
                            <Trash2 className="w-4 h-4 mr-2" />
                            Eliminar
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <AlertDialog open={!!deleteUserId} onOpenChange={() => setDeleteUserId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar eliminação</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita. O utilizador será permanentemente removido da plataforma.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDeleteUser}
              className="bg-destructive hover:bg-destructive/90"
            >
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {editUser && (
        <EditUserDialog
          user={editUser}
          open={!!editUser}
          onOpenChange={() => setEditUser(null)}
          onSuccess={fetchUsers}
        />
      )}
    </>
  );
}