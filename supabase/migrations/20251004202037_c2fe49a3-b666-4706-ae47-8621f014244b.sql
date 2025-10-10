-- Regras de alerta de exemplo

-- 1) Loja abaixo de 50% da meta B2C por 15 dias → Coordenacao + prioridade média
insert into alert_rules (
  nome, 
  descricao, 
  metrica, 
  condicao, 
  valor, 
  periodo, 
  filtro_nivel, 
  filtro_publico, 
  filtro_loja, 
  prioridade
)
values (
  'Loja abaixo meta B2C 50%',
  'Se produção B2C <50% da meta durante 15 dias',
  'producao_b2c_percent_meta', 
  '<', 
  50, 
  '15 days', 
  'coordenacao', 
  'todos', 
  null, 
  'media'
)
on conflict do nothing;

-- 2) KAM com >3 tarefas vencidas na semana → Coordenacao prioridade baixa
insert into alert_rules (
  nome, 
  descricao, 
  metrica, 
  condicao, 
  valor, 
  periodo, 
  filtro_nivel, 
  filtro_publico, 
  prioridade
)
values (
  'KAMs com tarefas vencidas',
  'Se um KAM excede 3 tarefas vencidas num período de 7 dias',
  'tarefas_vencidas_kam', 
  '>', 
  3, 
  '7 days', 
  'coordenacao', 
  'kam', 
  'baixa'
)
on conflict do nothing;