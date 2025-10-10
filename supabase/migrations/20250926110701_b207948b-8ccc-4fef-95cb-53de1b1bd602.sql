-- Insert sample data with correct tipo values
INSERT INTO public.rede_mgm (comercial_id, nome, telefone, email, estado, observacoes) VALUES
  ((SELECT id FROM public.profiles WHERE role = 'comercial' LIMIT 1), 'João Silva', '912345678', 'joao@example.com', 'ativo', 'Contacto inicial realizado'),
  ((SELECT id FROM public.profiles WHERE role = 'comercial' LIMIT 1), 'Maria Santos', '923456789', 'maria@example.com', 'convertido', 'Cliente convertido com sucesso'),
  ((SELECT id FROM public.profiles WHERE role = 'comercial' LIMIT 1), 'Pedro Costa', '934567890', 'pedro@example.com', 'ativo', 'Aguarda segundo contacto'),
  ((SELECT id FROM public.profiles WHERE role = 'comercial' LIMIT 1), 'Ana Oliveira', '945678901', 'ana@example.com', 'inativo', 'Sem interesse no momento');

-- Insert sample daily contracts
INSERT INTO public.contratos_diarios (comercial_id, data_registo, energia, gas, at, solares, pessoas_atendidas, observacoes, estado) VALUES
  ((SELECT id FROM public.profiles WHERE role = 'comercial' LIMIT 1), CURRENT_DATE, 2, 1, 0, 3, 15, 'Dia muito produtivo', 'pendente'),
  ((SELECT id FROM public.profiles WHERE role = 'comercial' LIMIT 1), CURRENT_DATE - 1, 1, 2, 1, 2, 12, 'Bom ritmo de trabalho', 'aprovado'),
  ((SELECT id FROM public.profiles WHERE role = 'comercial' LIMIT 1), CURRENT_DATE - 2, 3, 0, 2, 1, 18, 'Foco em energia e AT', 'aprovado');

-- Insert sample commercial tasks with valid tipo values
INSERT INTO public.tarefas_comerciais (comercial_id, titulo, descricao, tipo, prazo, estado) VALUES
  ((SELECT id FROM public.profiles WHERE role = 'comercial' LIMIT 1), 'Contactar João Silva', 'Follow-up do contacto MGM João Silva', 'contactar_mgm', NOW() + INTERVAL '1 day', 'pendente'),
  ((SELECT id FROM public.profiles WHERE role = 'comercial' LIMIT 1), 'Seguimento de contrato', 'Análise e seguimento dos contratos do mês', 'seguimento_contrato', NOW() + INTERVAL '3 days', 'pendente'),
  ((SELECT id FROM public.profiles WHERE role = 'comercial' LIMIT 1), 'Registo pendente', 'Completar registo diário em falta', 'registo_diario', NOW() - INTERVAL '1 day', 'pendente');