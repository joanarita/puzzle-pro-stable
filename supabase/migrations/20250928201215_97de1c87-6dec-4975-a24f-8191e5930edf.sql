-- Fix RLS policies for b2b_parceiros to allow proper partner creation

-- Drop existing problematic INSERT policy for KAMs
DROP POLICY IF EXISTS "p_b2b_parceiros_ins_kam" ON b2b_parceiros;

-- Create new INSERT policy for KAMs that properly handles owner_kam_id
CREATE POLICY "KAM can insert own parceiros" 
ON b2b_parceiros 
FOR INSERT 
TO authenticated
WITH CHECK (
  app_role() = 'kam' AND 
  (owner_kam_id IS NULL OR owner_kam_id = auth.uid())
);

-- Create contacts subtable for partners
CREATE TABLE IF NOT EXISTS b2b_parceiros_contactos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parceiro_id uuid REFERENCES b2b_parceiros(id) ON DELETE CASCADE,
  nome text NOT NULL,
  email text NOT NULL,
  telefone text NOT NULL,
  is_principal boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(parceiro_id, email) -- Prevent duplicate emails per partner
);

-- Enable RLS on contacts table
ALTER TABLE b2b_parceiros_contactos ENABLE ROW LEVEL SECURITY;

-- RLS policies for contacts
CREATE POLICY "KAM can manage own partner contacts" 
ON b2b_parceiros_contactos 
FOR ALL 
TO authenticated
USING (EXISTS (
  SELECT 1 FROM b2b_parceiros p 
  WHERE p.id = parceiro_id 
    AND ((app_role() = 'kam' AND p.owner_kam_id = auth.uid()) OR app_role() = 'coordenacao')
));

-- Function to check if partner already exists
CREATE OR REPLACE FUNCTION check_partner_exists(
  nome_empresa text, 
  contacto_email text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM b2b_parceiros p
    LEFT JOIN b2b_parceiros_contactos c ON c.parceiro_id = p.id
    WHERE LOWER(p.nome) = LOWER(nome_empresa)
       OR LOWER(c.email) = LOWER(contacto_email)
  );
END;
$$;

-- Update the trigger function to handle owner_kam_id properly
CREATE OR REPLACE FUNCTION public.trg_b2b_parceiros_validate()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
begin
  if coalesce(trim(new.contacto_nome),'') = '' then
    raise exception 'Nome do contacto é obrigatório';
  end if;
  if coalesce(trim(new.contacto_email),'') = '' or new.contacto_email !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$' then
    raise exception 'Email de contacto inválido/obrigatório';
  end if;
  if coalesce(trim(new.contacto_telefone),'') = '' then
    raise exception 'Telefone de contacto é obrigatório';
  end if;
  if new.potencial_estimado_kwh is null or new.potencial_estimado_kwh < 0 then
    raise exception 'Potencial estimado (kWh) é obrigatório e >= 0';
  end if;
  if new.estado = 'fechado_perdido' and coalesce(trim(new.motivo_perda),'') = '' then
    raise exception 'Motivo da perda é obrigatório ao fechar como perdido';
  end if;
  
  -- Set owner_kam_id if not set
  if new.owner_kam_id is null then
    new.owner_kam_id := auth.uid();
  end if;
  
  -- Set id_kam if not set (for consistency)
  if new.id_kam is null then
    new.id_kam := auth.uid();
  end if;
  
  return new;
end;
$$;