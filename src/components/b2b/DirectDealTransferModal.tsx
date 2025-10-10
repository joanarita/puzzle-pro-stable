
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useState, useEffect } from "react";

const transferSchema = z.object({
  de_kam: z.string().min(1, "KAM de origem é obrigatório"),
  para_kam: z.string().min(1, "KAM de destino é obrigatório"),
  motivo: z.string().optional(),
});

type TransferFormData = z.infer<typeof transferSchema>;

interface DirectDealTransferModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

interface KAMOption {
  id: string;
  nome: string;
  email: string;
}

export function DirectDealTransferModal({ onClose, onSuccess }: DirectDealTransferModalProps) {
  const { toast } = useToast();
  const [kams, setKAMs] = useState<KAMOption[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setValue,
    watch
  } = useForm<TransferFormData>({
    resolver: zodResolver(transferSchema),
  });

  // Fetch KAMs
  useEffect(() => {
    const fetchKAMs = async () => {
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('id, nome, email')
          .eq('role', 'kam')
          .eq('estado', 'ativo')
          .order('nome');

        if (error) throw error;
        setKAMs(data || []);
      } catch (error) {
        console.error('Error fetching KAMs:', error);
      }
    };

    fetchKAMs();
  }, []);

  const onSubmit = async (data: TransferFormData) => {
    if (data.de_kam === data.para_kam) {
      toast({
        title: "Erro",
        description: "KAM de origem e destino não podem ser iguais",
        variant: "destructive",
      });
      return;
    }

    try {
      setIsLoading(true);
      
      const { data: result, error } = await supabase.rpc('b2b_transfer_direct_deals', {
        p_de_kam: data.de_kam,
        p_para_kam: data.para_kam,
        p_motivo: data.motivo
      });

      if (error) throw error;

      const resultObj = result as { transferred_deals: number };

      toast({
        title: "Sucesso",
        description: `${resultObj.transferred_deals} negócios diretos transferidos com sucesso`,
      });

      onSuccess();
    } catch (error) {
      console.error('Error transferring deals:', error);
      toast({
        title: "Erro",
        description: "Erro ao transferir negócios diretos",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Transferir Negócios Diretos</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="de_kam">KAM de Origem *</Label>
            <Select onValueChange={(value) => setValue("de_kam", value)}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione o KAM de origem" />
              </SelectTrigger>
              <SelectContent>
                {kams.map((kam) => (
                  <SelectItem key={kam.id} value={kam.id}>
                    {kam.nome} ({kam.email})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.de_kam && (
              <p className="text-sm text-destructive">{errors.de_kam.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="para_kam">KAM de Destino *</Label>
            <Select onValueChange={(value) => setValue("para_kam", value)}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione o KAM de destino" />
              </SelectTrigger>
              <SelectContent>
                {kams.map((kam) => (
                  <SelectItem key={kam.id} value={kam.id}>
                    {kam.nome} ({kam.email})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.para_kam && (
              <p className="text-sm text-destructive">{errors.para_kam.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="motivo">Motivo (opcional)</Label>
            <Textarea
              id="motivo"
              {...register("motivo")}
              placeholder="Descreva o motivo da transferência..."
              rows={3}
            />
          </div>

          <div className="flex gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1"
              disabled={isSubmitting || isLoading}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || isLoading}
              className="flex-1"
            >
              {isSubmitting || isLoading ? "Transferindo..." : "Transferir"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}