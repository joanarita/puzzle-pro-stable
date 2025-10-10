
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const lossReasonSchema = z.object({
  motivo_perda: z.string().min(1, "Motivo da perda é obrigatório"),
});

type LossReasonFormData = z.infer<typeof lossReasonSchema>;

interface LossReasonModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
  partnerName: string;
}

export function LossReasonModal({ isOpen, onClose, onConfirm, partnerName }: LossReasonModalProps) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset
  } = useForm<LossReasonFormData>({
    resolver: zodResolver(lossReasonSchema),
  });

  const onSubmit = async (data: LossReasonFormData) => {
    onConfirm(data.motivo_perda);
    reset();
    onClose();
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Motivo da Perda</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            O parceiro <strong>{partnerName}</strong> será marcado como "Perdido".
            Por favor, indique o motivo:
          </p>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="motivo_perda">Motivo da Perda *</Label>
              <Textarea
                id="motivo_perda"
                {...register("motivo_perda")}
                placeholder="Ex: Optou por concorrente, preço muito alto, não teve interesse..."
                rows={4}
              />
              {errors.motivo_perda && (
                <p className="text-sm text-destructive">{errors.motivo_perda.message}</p>
              )}
            </div>

            <div className="flex gap-2 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                className="flex-1"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                variant="destructive"
                className="flex-1"
              >
                {isSubmitting ? "Confirmando..." : "Confirmar Perda"}
              </Button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}