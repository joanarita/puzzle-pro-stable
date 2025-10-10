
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

const partnerSchema = z.object({
  nome: z.string().trim().min(1, "Nome da empresa é obrigatório").max(100, "Nome muito longo"),
  setor: z.string().min(1, "Setor é obrigatório"),
  localizacao: z.string().trim().min(1, "Localização é obrigatória").max(100, "Localização muito longa"),
  contacto_principal: z.string().optional(),
  potencial_estimado_kwh: z.number().min(1, "Potencial deve ser maior que 0").int("Deve ser um número inteiro"),
  contacto_nome: z.string().trim().min(1, "Nome do contacto é obrigatório").max(100, "Nome muito longo"),
  contacto_email: z.string().trim().email("Email inválido").min(1, "Email do contacto é obrigatório"),
  contacto_telefone: z.string().trim().min(1, "Telefone do contacto é obrigatório").max(20, "Telefone muito longo"),
});

type PartnerFormData = {
  nome: string;
  setor: string;
  localizacao: string;
  contacto_principal?: string;
  potencial_estimado_kwh: number;
  contacto_nome: string;
  contacto_email: string;
  contacto_telefone: string;
};

interface CreatePartnerModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

const sectors = [
  'Indústria',
  'Comércio',
  'Serviços',
  'Hotelaria',
  'Educação',
  'Saúde',
  'Agricultura',
  'Construção',
  'Tecnologia',
  'Outros'
];

export function CreatePartnerModal({ onClose, onSuccess }: CreatePartnerModalProps) {
  const { createPartner } = useCRMB2B();
  
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setValue,
    watch
  } = useForm<PartnerFormData>({
    resolver: zodResolver(partnerSchema),
  });

  const onSubmit = async (data: PartnerFormData) => {
    try {
      await createPartner(data);
      onSuccess();
    } catch (error: any) {
      // Error handling is done in the createPartner function
      console.error('Error in form submission:', error);
    }
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Novo Parceiro</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="nome">Nome da Empresa *</Label>
            <Input
              id="nome"
              {...register("nome")}
              placeholder="Nome da empresa parceira"
            />
            {errors.nome && (
              <p className="text-sm text-destructive">{errors.nome.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="setor">Setor *</Label>
            <Select onValueChange={(value) => setValue("setor", value)}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione o setor" />
              </SelectTrigger>
              <SelectContent>
                {sectors.map((sector) => (
                  <SelectItem key={sector} value={sector}>
                    {sector}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.setor && (
              <p className="text-sm text-destructive">{errors.setor.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="localizacao">Localização *</Label>
            <Input
              id="localizacao"
              {...register("localizacao")}
              placeholder="Cidade, distrito"
            />
            {errors.localizacao && (
              <p className="text-sm text-destructive">{errors.localizacao.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="contacto_principal">Contacto Principal</Label>
            <Input
              id="contacto_principal"
              {...register("contacto_principal")}
              placeholder="Nome e telefone/email"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="contacto_nome">Nome do Contacto *</Label>
            <Input
              id="contacto_nome"
              {...register("contacto_nome")}
              placeholder="Nome completo do contacto principal"
            />
            {errors.contacto_nome && (
              <p className="text-sm text-destructive">{errors.contacto_nome.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="contacto_email">Email do Contacto *</Label>
            <Input
              id="contacto_email"
              type="email"
              {...register("contacto_email")}
              placeholder="email@empresa.com"
            />
            {errors.contacto_email && (
              <p className="text-sm text-destructive">{errors.contacto_email.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="contacto_telefone">Telefone do Contacto *</Label>
            <Input
              id="contacto_telefone"
              {...register("contacto_telefone")}
              placeholder="+351 XXX XXX XXX"
            />
            {errors.contacto_telefone && (
              <p className="text-sm text-destructive">{errors.contacto_telefone.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="potencial_estimado_kwh">Potencial de Consumo Anual (kWh) *</Label>
            <Input
              id="potencial_estimado_kwh"
              type="number"
              min="1"
              step="1"
              {...register("potencial_estimado_kwh", { 
                valueAsNumber: true
              })}
              placeholder="Ex: 500000"
            />
            {errors.potencial_estimado_kwh && (
              <p className="text-sm text-destructive">{errors.potencial_estimado_kwh.message}</p>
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
              {isSubmitting ? "Criando..." : "Criar Parceiro"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}