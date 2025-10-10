-- Fix security warning: set search_path for the trigger function
create or replace function log_parametro_update()
returns trigger as $$
begin
  insert into parametros_historico (parametro_id, nome_parametro, valor_antigo, valor_novo, alterado_por)
  values (new.id, new.nome_parametro, old.valor, new.valor, new.alterado_por);
  return new;
end;
$$ language plpgsql security definer set search_path = public;