-- Índices adicionais para performance
create index if not exists idx_alerts_tipo_estado on alerts(tipo, estado);

-- Enable Realtime para as tabelas
alter publication supabase_realtime add table alerts;
alter publication supabase_realtime add table alert_rules;

-- Atualizar schema cache
notify pgrst, 'reload schema';