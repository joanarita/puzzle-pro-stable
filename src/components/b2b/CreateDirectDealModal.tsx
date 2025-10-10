
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

const directDealSchema = z.object({
  nome_empresa: z.string().min(1, "Nome da empresa é obrigatório"),
  setor: z.string().min(1, "Setor é obrigatório"),
  localizacao: z.string().min(1, "Localização é obrigatória"),
  contacto_nome: z.string().min(1, "Nome do contacto é obrigatório"),
  contacto_email: z.string().email("Email inválido").min(1, "Email do contacto é obrigatório"),
  contacto_telefone: z.string().min(1, "Telefone do contacto é obrigatório"),
  cma_kwh: z.number().min(1, "CMA deve ser maior que 0"),
  margem_k: z.number().min(1, "Margem K deve ser maior que 0"),
  duracao_meses: z.number().min(1, "Duração deve ser maior que 0").default(12),
});

type DirectDealFormData = z.infer<typeof directDealSchema>;

interface CreateDirectDealModalProps {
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

export function CreateDirectDealModal({ onClose, onSuccess }: CreateDirectDealModalProps) {
  const { createDirectDeal } = useCRMB2B();
  
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setValue,
    watch
  } = useForm<DirectDealFormData>({
    resolver: zodResolver(directDealSchema),
    defaultValues: {
      duracao_meses: 12
    }
  });

  const onSubmit = async (data: DirectDealFormData) => {
    try {
      await createDirectDeal(data);
      onSuccess();
    } catch (error) {
      console.error('Error creating direct deal:', error);
    }
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Novo Negócio Direto</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="nome_empresa">Nome da Empresa *</Label>
            <Input
              id="nome_empresa"
              {...register("nome_empresa")}
              placeholder="Nome do cliente"
            />
            {errors.nome_empresa && (
              <p className="text-sm text-destructive">{errors.nome_empresa.message}</p>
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

          {/* Contact Fields */}
          <div className="border-t pt-4">
            <h3 className="text-sm font-medium mb-3">Contacto Principal</h3>
            
            <div className="space-y-2">
              <Label htmlFor="contacto_nome">Nome do Contacto *</Label>
              <Input
                id="contacto_nome"
                {...register("contacto_nome")}
                placeholder="Nome completo"
              />
              {errors.contacto_nome && (
                <p className="text-sm text-destructive">{errors.contacto_nome.message}</p>
              )}
            </div>

            <div className="space-y-2 mt-3">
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

            <div className="space-y-2 mt-3">
              <Label htmlFor="contacto_telefone">Telefone do Contacto *</Label>
              <Input
                id="contacto_telefone"
                {...register("contacto_telefone")}
                placeholder="123 456 789"
              />
              {errors.contacto_telefone && (
                <p className="text-sm text-destructive">{errors.contacto_telefone.message}</p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="cma_kwh">CMA kWh/ano *</Label>
            <Input
              id="cma_kwh"
              type="number"
              min="1"
              {...register("cma_kwh", { valueAsNumber: true })}
              placeholder="Ex: 500000"
            />
            {errors.cma_kwh && (
              <p className="text-sm text-destructive">{errors.cma_kwh.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="margem_k">Margem K *</Label>
            <Input
              id="margem_k"
              type="number"
              min="1"
              step="0.1"
              {...register("margem_k", { valueAsNumber: true })}
              placeholder="Ex: 1.5"
            />
            {errors.margem_k && (
              <p className="text-sm text-destructive">{errors.margem_k.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="duracao_meses">Duração (meses) *</Label>
            <Input
              id="duracao_meses"
              type="number"
              min="1"
              {...register("duracao_meses", { valueAsNumber: true })}
              placeholder="12"
            />
            {errors.duracao_meses && (
              <p className="text-sm text-destructive">{errors.duracao_meses.message}</p>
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
              {isSubmitting ? "Criando..." : "Criar Negócio"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}