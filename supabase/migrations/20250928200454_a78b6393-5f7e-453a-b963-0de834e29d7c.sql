-- Fix search_path for the validation function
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
  if new.owner_kam_id is null then
    new.owner_kam_id := auth.uid();
  end if;
  return new;
end;
$$;