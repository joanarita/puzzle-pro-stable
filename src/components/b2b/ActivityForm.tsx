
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
import { useCRMB2B } from "@/hooks/useCRMB2B";

const activitySchema = z.object({
  tipo: z.enum(['reuniao', 'chamada', 'email', 'nota'], {
    required_error: "Tipo de atividade é obrigatório"
  }),
  descricao: z.string().min(1, "Descrição é obrigatória"),
});

type ActivityFormData = z.infer<typeof activitySchema>;

interface ActivityFormProps {
  partnerId: string;
  onClose: () => void;
  onSuccess: () => void;
}

const activityTypes = [
  { value: 'reuniao', label: 'Reunião' },
  { value: 'chamada', label: 'Chamada' },
  { value: 'email', label: 'Email' },
  { value: 'nota', label: 'Nota' }
];

export function ActivityForm({ partnerId, onClose, onSuccess }: ActivityFormProps) {
  const { addActivity } = useCRMB2B();
  
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setValue,
    watch
  } = useForm<ActivityFormData>({
    resolver: zodResolver(activitySchema),
  });

  const onSubmit = async (data: ActivityFormData) => {
    try {
      await addActivity({
        id_parceiro: partnerId,
        ...data
      });
      onSuccess();
    } catch (error) {
      console.error('Error adding activity:', error);
    }
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Adicionar Atividade</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="tipo">Tipo de Atividade *</Label>
            <Select onValueChange={(value) => setValue("tipo", value as any)}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione o tipo" />
              </SelectTrigger>
              <SelectContent>
                {activityTypes.map((type) => (
                  <SelectItem key={type.value} value={type.value}>
                    {type.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.tipo && (
              <p className="text-sm text-destructive">{errors.tipo.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="descricao">Descrição *</Label>
            <Textarea
              id="descricao"
              {...register("descricao")}
              placeholder="Descreva a atividade realizada..."
              rows={4}
            />
            {errors.descricao && (
              <p className="text-sm text-destructive">{errors.descricao.message}</p>
            )}
          </div>

          <div className="flex gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="flex-1"
            >
              {isSubmitting ? "Adicionando..." : "Adicionar"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}