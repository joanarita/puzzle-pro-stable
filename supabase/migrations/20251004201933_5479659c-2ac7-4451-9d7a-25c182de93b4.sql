-- Funções utilitárias de métricas
create or replace function metr_producao_b2c_percent_meta(p_loja uuid, p_periodo text)
returns numeric 
language plpgsql
security definer
set search_path = public
as $$
declare 
  v_meta numeric := 100; 
  v_real numeric := 0;
begin
  -- TODO: adaptar às fontes reais quando tiveres a tabela de contratos B2C
  select coalesce(sum(quantidade), 0) into v_real
  from contratos
  where (loja_id = p_loja or p_loja is null)
    and created_at >= now() - (p_periodo)::interval;
  
  return case when v_meta = 0 then 0 else (v_real / v_meta) * 100 end;
exception
  when undefined_table then
    -- Se a tabela ainda não existir, retorna 0
    return 0;
end;
$$;

create or replace function metr_tarefas_vencidas_kam(p_user uuid, p_periodo text)
returns int 
language plpgsql
security definer
set search_path = public
as $$
begin
  return (
    select count(*)::int 
    from alerts
    where tipo = 'tarefa' 
      and nivel = 'comercial'
      and assigned_user_id = p_user
      and estado = 'vencido'
      and created_at >= now() - (p_periodo)::interval
  );
end;
$$;

-- Executor de regras: varre alert_rules e cria/atualiza alerts
create or replace function run_alert_rules()
returns void 
language plpgsql
security definer
set search_path = public
as $$
declare 
  r alert_rules%rowtype;
  v_val numeric;
  v_match boolean;
  v_titulo text;
  v_desc text;
  v_nivel alert_nivel;
  v_loja uuid;
begin
  for r in select * from alert_rules where ativo loop
    v_nivel := r.filtro_nivel;
    v_loja := r.filtro_loja;

    -- calcular a métrica (adiciona mais cases conforme necessário)
    if r.metrica = 'producao_b2c_percent_meta' then
      v_val := metr_producao_b2c_percent_meta(v_loja, r.periodo);
      v_titulo := 'Loja abaixo da meta B2C';
      v_desc := 'Produção B2C abaixo do objetivo no período ' || r.periodo;
      
    elsif r.metrica = 'tarefas_vencidas_kam' then
      -- para simplicidade, trata a nível de coordenação agregando
      select coalesce(sum(metr_tarefas_vencidas_kam(p.id, r.periodo)), 0) into v_val
      from profiles p 
      where p.role = 'kam';
      
      v_titulo := 'KAMs com tarefas vencidas';
      v_desc := 'Existem tarefas vencidas de KAMs acima do limiar.';
    else
      continue;
    end if;

    -- avaliar condição
    execute format('select %s %s %s', v_val, r.condicao, r.valor) into v_match;

    if v_match then
      -- inserir alerta se condição for verdadeira (evita duplicados com on conflict)
      insert into alerts (
        tipo, 
        titulo, 
        descricao, 
        prioridade, 
        estado, 
        nivel, 
        origem_regra_id, 
        loja_id,
        created_at
      )
      values (
        'alerta', 
        v_titulo, 
        v_desc, 
        r.prioridade, 
        'pendente', 
        v_nivel, 
        r.id, 
        v_loja,
        now()
      )
      on conflict do nothing;
    end if;
  end loop;
end;
$$;