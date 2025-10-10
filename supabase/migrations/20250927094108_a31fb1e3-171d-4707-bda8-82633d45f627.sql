-- Create enum for contact estado
CREATE TYPE public.contact_estado AS ENUM ('ativo', 'contactado', 'convertido', 'inativo');

-- Create rede_mgm_contacts table
CREATE TABLE public.rede_mgm_contacts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    parent_contact_id UUID REFERENCES public.rede_mgm_contacts(id) ON DELETE SET NULL,
    nome TEXT NOT NULL,
    telefone TEXT NOT NULL,
    email TEXT,
    estado public.contact_estado NOT NULL DEFAULT 'ativo',
    nivel INTEGER NOT NULL DEFAULT 1,
    data_criacao TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    observacoes TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add unique constraint for telefone per user
ALTER TABLE public.rede_mgm_contacts 
ADD CONSTRAINT unique_telefone_per_user UNIQUE (user_id, telefone);

-- Add constraint: level 1 contacts cannot be inactive
ALTER TABLE public.rede_mgm_contacts 
ADD CONSTRAINT level_1_cannot_be_inactive 
CHECK (NOT (nivel = 1 AND estado = 'inativo'));

-- Create function to auto-calculate nivel
CREATE OR REPLACE FUNCTION public.calculate_contact_nivel()
RETURNS TRIGGER AS $$
BEGIN
    -- If no parent, set nivel to 1
    IF NEW.parent_contact_id IS NULL THEN
        NEW.nivel = 1;
    ELSE
        -- Get parent's nivel and add 1
        SELECT nivel + 1 INTO NEW.nivel
        FROM public.rede_mgm_contacts
        WHERE id = NEW.parent_contact_id;
        
        -- If parent not found, default to 1
        IF NEW.nivel IS NULL THEN
            NEW.nivel = 1;
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for nivel calculation
CREATE TRIGGER calculate_contact_nivel_trigger
    BEFORE INSERT OR UPDATE ON public.rede_mgm_contacts
    FOR EACH ROW
    EXECUTE FUNCTION public.calculate_contact_nivel();

-- Create trigger for updated_at
CREATE TRIGGER update_rede_mgm_contacts_updated_at
    BEFORE UPDATE ON public.rede_mgm_contacts
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- Enable RLS
ALTER TABLE public.rede_mgm_contacts ENABLE ROW LEVEL SECURITY;

-- RLS Policies
-- Comerciais can only see/manage their own contacts
CREATE POLICY "Users can manage their own MGM contacts"
ON public.rede_mgm_contacts
FOR ALL
USING (
    EXISTS (
        SELECT 1 FROM public.profiles
        WHERE profiles.user_id = auth.uid()
        AND (
            profiles.id = rede_mgm_contacts.user_id
            OR profiles.role IN ('coordenacao', 'direcao')
        )
    )
);

-- Create helper views
-- View for active/converted contacts only
CREATE VIEW public.rede_mgm_ativos AS
SELECT *
FROM public.rede_mgm_contacts
WHERE estado IN ('ativo', 'convertido');

-- View for pending contacts (not yet contacted)
CREATE VIEW public.rede_mgm_pendentes AS
SELECT *
FROM public.rede_mgm_contacts
WHERE estado = 'ativo';

-- Grant access to views
GRANT SELECT ON public.rede_mgm_ativos TO authenticated;
GRANT SELECT ON public.rede_mgm_pendentes TO authenticated;

-- Apply RLS to views
ALTER VIEW public.rede_mgm_ativos SET (security_invoker = true);
ALTER VIEW public.rede_mgm_pendentes SET (security_invoker = true);