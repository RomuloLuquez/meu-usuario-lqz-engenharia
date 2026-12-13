-- Fase 1: todas as tabelas do app, espelhando o que existe no mockData.js.
-- RLS ligada em todas e SEM nenhuma policy ainda: fechado para todo mundo
-- até a fase de permissões. GRANT só para authenticated (nunca anon).

create or replace function public.tocar_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;

create table public.obras (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique,
  nome text not null,
  tipo text not null check (tipo in ('Apartamento', 'Praça', 'Escola', 'Campo', 'Quadra', 'Outro')),
  situacao text not null default 'Em andamento' check (situacao in ('Em andamento', 'Paralisada', 'Concluída')),
  contratante text not null,
  endereco text,
  data_inicio date,
  data_prevista_termino date,
  percentual_avanco numeric(5,2) not null default 0,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (data_prevista_termino is null or data_inicio is null or data_prevista_termino >= data_inicio)
);
create trigger obras_updated_at before update on public.obras for each row execute function public.tocar_updated_at();
alter table public.obras enable row level security;
grant select, insert, update, delete on public.obras to authenticated, service_role;


-- Pessoas: uma linha por login (o id é o mesmo do auth.users).
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null default '',
  email text not null unique,
  role text not null default 'usuario' check (role in ('admin_master', 'gerente', 'usuario', 'cliente')),
  status text not null default 'pendente' check (status in ('pendente', 'ativo', 'bloqueado')),
  module_permissions jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
grant select, insert, update on public.profiles to authenticated, service_role;
create trigger profiles_updated_at before update on public.profiles for each row execute function public.tocar_updated_at();

-- Quem participa de qual obra (o admin_master vê todas sem precisar estar aqui).
create table public.membros (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (obra_id, profile_id)
);
create index on public.membros (profile_id);
alter table public.membros enable row level security;
grant select, insert, update, delete on public.membros to authenticated, service_role;
create trigger membros_updated_at before update on public.membros for each row execute function public.tocar_updated_at();

create table public.obras_contratos (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras(id) on delete restrict,
  valor_contrato numeric(14,2) not null check (valor_contrato >= 0),
  observacao text,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (obra_id)
);
create trigger obras_contratos_updated_at before update on public.obras_contratos for each row execute function public.tocar_updated_at();
alter table public.obras_contratos enable row level security;
grant select, insert, update, delete on public.obras_contratos to authenticated, service_role;

create table public.fornecedores (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  documento text,
  telefone text,
  email text,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger fornecedores_updated_at before update on public.fornecedores for each row execute function public.tocar_updated_at();
alter table public.fornecedores enable row level security;
grant select, insert, update, delete on public.fornecedores to authenticated, service_role;

create table public.pagamentos (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras(id) on delete restrict,
  fornecedor_id uuid references public.fornecedores(id) on delete restrict,
  data_pagamento date not null,
  valor numeric(14,2) not null check (valor > 0),
  forma text not null check (forma in ('PIX', 'Boleto', 'Transferência', 'Cartão', 'Dinheiro')),
  categoria text not null check (categoria in ('Material', 'Mão de obra', 'Equipamento', 'Serviço terceirizado', 'Taxas e outros')),
  descricao text,
  comprovante_caminho text,
  dispensa_motivo text,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger pagamentos_updated_at before update on public.pagamentos for each row execute function public.tocar_updated_at();
alter table public.pagamentos enable row level security;
grant select, insert, update, delete on public.pagamentos to authenticated, service_role;

create table public.notas_fiscais (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras(id) on delete restrict,
  fornecedor_id uuid not null references public.fornecedores(id) on delete restrict,
  numero text not null,
  data_emissao date not null,
  valor numeric(14,2) not null check (valor > 0),
  recebida_por text check (recebida_por in ('E-mail', 'WhatsApp', 'Em mãos')),
  arquivo_caminho text,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger notas_fiscais_updated_at before update on public.notas_fiscais for each row execute function public.tocar_updated_at();
alter table public.notas_fiscais enable row level security;
grant select, insert, update, delete on public.notas_fiscais to authenticated, service_role;

create table public.pagamento_notas (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras(id) on delete restrict,
  pagamento_id uuid not null references public.pagamentos(id) on delete cascade,
  nota_id uuid not null references public.notas_fiscais(id) on delete cascade,
  valor numeric(14,2) not null check (valor > 0),
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (pagamento_id, nota_id)
);
create trigger pagamento_notas_updated_at before update on public.pagamento_notas for each row execute function public.tocar_updated_at();
alter table public.pagamento_notas enable row level security;
grant select, insert, update, delete on public.pagamento_notas to authenticated, service_role;

create table public.diarios (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras(id) on delete restrict,
  data date not null,
  clima text not null check (clima in ('Sol', 'Nublado', 'Chuva', 'Chuva forte')),
  efetivo_proprio integer not null default 0 check (efetivo_proprio >= 0),
  efetivo_terceiros integer not null default 0 check (efetivo_terceiros >= 0),
  atividades text not null,
  ocorrencias text,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (obra_id, data)
);
create trigger diarios_updated_at before update on public.diarios for each row execute function public.tocar_updated_at();
alter table public.diarios enable row level security;
grant select, insert, update, delete on public.diarios to authenticated, service_role;

create table public.fotos (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras(id) on delete restrict,
  diario_id uuid references public.diarios(id) on delete cascade,
  caminho text not null,
  legenda text,
  visivel_cliente boolean not null default false,
  data date not null default current_date,
  cor text,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger fotos_updated_at before update on public.fotos for each row execute function public.tocar_updated_at();
alter table public.fotos enable row level security;
grant select, insert, update, delete on public.fotos to authenticated, service_role;

create table public.equipamentos (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid references public.obras(id) on delete restrict,
  nome text not null,
  codigo text,
  origem text not null check (origem in ('Próprio', 'Locado')),
  fornecedor_id uuid references public.fornecedores(id) on delete restrict,
  situacao text not null check (situacao in ('Em uso', 'Parado', 'Em manutenção', 'Devolvido')),
  data_chegada date,
  devolver_ate date,
  observacao text,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger equipamentos_updated_at before update on public.equipamentos for each row execute function public.tocar_updated_at();
alter table public.equipamentos enable row level security;
grant select, insert, update, delete on public.equipamentos to authenticated, service_role;

create table public.servicos (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras(id) on delete restrict,
  item text not null,
  descricao text not null,
  unidade text not null,
  quantidade numeric(14,4) not null check (quantidade >= 0),
  inicio_previsto date,
  fim_previsto date,
  percentual_realizado numeric(5,2) not null default 0 check (percentual_realizado between 0 and 100),
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger servicos_updated_at before update on public.servicos for each row execute function public.tocar_updated_at();
alter table public.servicos enable row level security;
grant select, insert, update, delete on public.servicos to authenticated, service_role;

create table public.servicos_precos (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras(id) on delete restrict,
  servico_id uuid not null references public.servicos(id) on delete cascade,
  preco_unitario numeric(14,2) not null check (preco_unitario >= 0),
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (servico_id)
);
create trigger servicos_precos_updated_at before update on public.servicos_precos for each row execute function public.tocar_updated_at();
alter table public.servicos_precos enable row level security;
grant select, insert, update, delete on public.servicos_precos to authenticated, service_role;

create table public.atividades (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras(id) on delete restrict,
  semana_inicio date not null,
  servico_id uuid references public.servicos(id) on delete restrict,
  descricao text not null,
  responsavel text,
  dia_previsto date not null,
  situacao text not null default 'Planejada' check (situacao in ('Planejada', 'Em andamento', 'Concluída', 'Não feita')),
  motivo text,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger atividades_updated_at before update on public.atividades for each row execute function public.tocar_updated_at();
alter table public.atividades enable row level security;
grant select, insert, update, delete on public.atividades to authenticated, service_role;

create table public.eap_atividades (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras(id) on delete restrict,
  pai_id uuid references public.eap_atividades(id) on delete cascade,
  ordem integer not null default 0,
  titulo text not null,
  inicio date,
  fim date,
  percentual numeric(5,2) not null default 0 check (percentual between 0 and 100),
  situacao text not null default 'Planejada' check (situacao in ('Planejada', 'Em andamento', 'Concluída', 'Não feita')),
  responsavel text,
  servico_id uuid references public.servicos(id) on delete restrict,
  motivo text,
  arquivada boolean not null default false,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger eap_atividades_updated_at before update on public.eap_atividades for each row execute function public.tocar_updated_at();
alter table public.eap_atividades enable row level security;
grant select, insert, update, delete on public.eap_atividades to authenticated, service_role;

create table public.obras_calendario (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras(id) on delete restrict,
  dias jsonb not null default '[1,2,3,4,5]',
  feriados jsonb not null default '[]',
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (obra_id)
);
create trigger obras_calendario_updated_at before update on public.obras_calendario for each row execute function public.tocar_updated_at();
alter table public.obras_calendario enable row level security;
grant select, insert, update, delete on public.obras_calendario to authenticated, service_role;

create table public.restricoes (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras(id) on delete restrict,
  atividade_id uuid references public.eap_atividades(id) on delete cascade,
  descricao text not null,
  tipo text not null check (tipo in ('Material', 'Mão de Obra', 'Método', 'Equipamento', 'Projeto', 'Segurança', 'Logística')),
  prazo date,
  responsavel text,
  semana_inicio date,
  resolvida boolean not null default false,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger restricoes_updated_at before update on public.restricoes for each row execute function public.tocar_updated_at();
alter table public.restricoes enable row level security;
grant select, insert, update, delete on public.restricoes to authenticated, service_role;

create table public.medicoes (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras(id) on delete restrict,
  mes_referencia date not null,
  situacao text not null default 'Rascunho' check (situacao in ('Rascunho', 'Enviada', 'Aprovada')),
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (obra_id, mes_referencia)
);
create trigger medicoes_updated_at before update on public.medicoes for each row execute function public.tocar_updated_at();
alter table public.medicoes enable row level security;
grant select, insert, update, delete on public.medicoes to authenticated, service_role;

create table public.materiais (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  unidade text not null,
  categoria text not null check (categoria in ('Grosso', 'Acabamento', 'Instalações')),
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger materiais_updated_at before update on public.materiais for each row execute function public.tocar_updated_at();
alter table public.materiais enable row level security;
grant select, insert, update, delete on public.materiais to authenticated, service_role;

create table public.pedidos (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras(id) on delete restrict,
  material_id uuid not null references public.materiais(id) on delete restrict,
  quantidade numeric(14,4) not null check (quantidade > 0),
  frente text,
  prioridade text not null default 'Normal' check (prioridade in ('Normal', 'Crítico')),
  situacao text not null default 'Solicitar' check (situacao in ('Solicitar', 'Em cotação', 'Comprado', 'No almoxarifado', 'Entregue na frente')),
  fornecedor_id uuid references public.fornecedores(id) on delete restrict,
  previsao_entrega date,
  qtd_recebida numeric(14,4),
  qtd_bate_nf boolean,
  estado_ok boolean,
  avarias text,
  observacao_recebimento text,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger pedidos_updated_at before update on public.pedidos for each row execute function public.tocar_updated_at();
alter table public.pedidos enable row level security;
grant select, insert, update, delete on public.pedidos to authenticated, service_role;

create table public.pedido_historico (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras(id) on delete restrict,
  pedido_id uuid not null references public.pedidos(id) on delete cascade,
  situacao text not null check (situacao in ('Solicitar', 'Em cotação', 'Comprado', 'No almoxarifado', 'Entregue na frente')),
  data date not null default current_date,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger pedido_historico_updated_at before update on public.pedido_historico for each row execute function public.tocar_updated_at();
alter table public.pedido_historico enable row level security;
grant select, insert, update, delete on public.pedido_historico to authenticated, service_role;

create table public.insumos (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras(id) on delete restrict,
  material_id uuid not null references public.materiais(id) on delete restrict,
  saldo_minimo numeric(14,4) not null default 0 check (saldo_minimo >= 0),
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (obra_id, material_id)
);
create trigger insumos_updated_at before update on public.insumos for each row execute function public.tocar_updated_at();
alter table public.insumos enable row level security;
grant select, insert, update, delete on public.insumos to authenticated, service_role;

create table public.movimentos (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras(id) on delete restrict,
  insumo_id uuid not null references public.insumos(id) on delete restrict,
  tipo text not null check (tipo in ('Entrada', 'Saída')),
  quantidade numeric(14,4) not null check (quantidade > 0),
  data date not null default current_date,
  frente text,
  origem text not null check (origem in ('Pedido', 'Manual')),
  pedido_id uuid references public.pedidos(id) on delete restrict,
  observacao text,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger movimentos_updated_at before update on public.movimentos for each row execute function public.tocar_updated_at();
alter table public.movimentos enable row level security;
grant select, insert, update, delete on public.movimentos to authenticated, service_role;

create table public.empreiteiro_contratos (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras(id) on delete restrict,
  fornecedor_id uuid not null references public.fornecedores(id) on delete restrict,
  descricao text not null,
  situacao text not null default 'Em Elaboração' check (situacao in ('Em Elaboração', 'Enviado p/ Aprovação', 'Aprovado / Ativo', 'Concluído')),
  tipo_valor text check (tipo_valor in ('Global', 'Por escopo')),
  valor_global numeric(14,2) check (valor_global >= 0),
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger empreiteiro_contratos_updated_at before update on public.empreiteiro_contratos for each row execute function public.tocar_updated_at();
alter table public.empreiteiro_contratos enable row level security;
grant select, insert, update, delete on public.empreiteiro_contratos to authenticated, service_role;

create table public.empreiteiro_itens (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras(id) on delete restrict,
  contrato_id uuid not null references public.empreiteiro_contratos(id) on delete cascade,
  descricao text not null,
  unidade text not null check (unidade in ('m²', 'm', 'un', 'vb')),
  quantidade numeric(14,4) not null check (quantidade >= 0),
  preco_unitario numeric(14,2) not null check (preco_unitario >= 0),
  ordem integer not null default 0,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger empreiteiro_itens_updated_at before update on public.empreiteiro_itens for each row execute function public.tocar_updated_at();
alter table public.empreiteiro_itens enable row level security;
grant select, insert, update, delete on public.empreiteiro_itens to authenticated, service_role;

create table public.empreiteiro_boletins (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras(id) on delete restrict,
  contrato_id uuid not null references public.empreiteiro_contratos(id) on delete restrict,
  numero integer not null,
  data date not null default current_date,
  valor numeric(14,2) check (valor >= 0),
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (contrato_id, numero)
);
create trigger empreiteiro_boletins_updated_at before update on public.empreiteiro_boletins for each row execute function public.tocar_updated_at();
alter table public.empreiteiro_boletins enable row level security;
grant select, insert, update, delete on public.empreiteiro_boletins to authenticated, service_role;

create table public.empreiteiro_boletim_linhas (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras(id) on delete restrict,
  boletim_id uuid not null references public.empreiteiro_boletins(id) on delete cascade,
  item_id uuid not null references public.empreiteiro_itens(id) on delete restrict,
  quantidade numeric(14,4) not null check (quantidade >= 0),
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (boletim_id, item_id)
);
create trigger empreiteiro_boletim_linhas_updated_at before update on public.empreiteiro_boletim_linhas for each row execute function public.tocar_updated_at();
alter table public.empreiteiro_boletim_linhas enable row level security;
grant select, insert, update, delete on public.empreiteiro_boletim_linhas to authenticated, service_role;

create table public.pendencias (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras(id) on delete restrict,
  numero integer not null,
  descricao text not null,
  local text not null,
  pavimento text,
  empresa_id uuid references public.fornecedores(id) on delete restrict,
  prazo date not null,
  responsavel text not null,
  data_vistoria date not null default current_date,
  vistoriado_por_id uuid references public.profiles(id) on delete set null,
  situacao text not null default 'Pendente' check (situacao in ('Pendente', 'Em andamento', 'Resolvido')),
  foto_url text,
  foto_evidencia_url text,
  data_resolucao date,
  observacoes text not null default '',
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (obra_id, numero)
);
create trigger pendencias_updated_at before update on public.pendencias for each row execute function public.tocar_updated_at();
alter table public.pendencias enable row level security;
grant select, insert, update, delete on public.pendencias to authenticated, service_role;

create table public.fvs_modelos (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique,
  nome text not null,
  categoria text not null check (categoria in ('Impermeabilização', 'Estrutura', 'Instalações', 'Acabamento')),
  versao integer not null default 1,
  grupos jsonb not null default '[]',
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger fvs_modelos_updated_at before update on public.fvs_modelos for each row execute function public.tocar_updated_at();
alter table public.fvs_modelos enable row level security;
grant select, insert, update, delete on public.fvs_modelos to authenticated, service_role;

create table public.fvs_vistorias (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras(id) on delete restrict,
  modelo_id uuid not null references public.fvs_modelos(id) on delete restrict,
  modelo_codigo text not null,
  modelo_nome text not null,
  modelo_versao integer not null,
  ambiente text not null,
  data date not null default current_date,
  inspetor_id uuid references public.profiles(id) on delete set null,
  situacao text not null default 'Em andamento' check (situacao in ('Em andamento', 'Concluída')),
  data_conclusao date,
  grupos jsonb not null default '[]',
  respostas jsonb not null default '{}',
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger fvs_vistorias_updated_at before update on public.fvs_vistorias for each row execute function public.tocar_updated_at();
alter table public.fvs_vistorias enable row level security;
grant select, insert, update, delete on public.fvs_vistorias to authenticated, service_role;

create table public.nao_conformidades (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras(id) on delete restrict,
  codigo text not null,
  vistoria_id uuid not null references public.fvs_vistorias(id) on delete restrict,
  item_id text not null,
  titulo text not null,
  descricao text not null,
  solucao text,
  severidade text not null check (severidade in ('Baixa', 'Média', 'Alta')),
  responsavel text,
  fotos jsonb not null default '[]',
  situacao text not null default 'Aberta' check (situacao in ('Aberta', 'Encaminhada', 'Corrigida', 'Fechada')),
  data_abertura date not null default current_date,
  data_fechamento date,
  timeline jsonb not null default '[]',
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (obra_id, codigo)
);
create trigger nao_conformidades_updated_at before update on public.nao_conformidades for each row execute function public.tocar_updated_at();
alter table public.nao_conformidades enable row level security;
grant select, insert, update, delete on public.nao_conformidades to authenticated, service_role;

create table public.gemba_observacoes (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras(id) on delete restrict,
  data date not null default current_date,
  local text not null,
  descricao text not null,
  causa_raiz text,
  acao text,
  desperdicios jsonb not null default '[]',
  responsavel text,
  prazo date,
  situacao text not null default 'Pendente' check (situacao in ('Pendente', 'Em andamento', 'Resolvido')),
  foto_url text,
  data_resolucao date,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger gemba_observacoes_updated_at before update on public.gemba_observacoes for each row execute function public.tocar_updated_at();
alter table public.gemba_observacoes enable row level security;
grant select, insert, update, delete on public.gemba_observacoes to authenticated, service_role;


-- Índices das chaves (filtro por obra e junções)
create index on public.obras (created_by);
create index on public.obras_contratos (created_by);
create index on public.fornecedores (created_by);
create index on public.pagamentos (fornecedor_id);
create index on public.pagamentos (created_by);
create index on public.pagamentos (obra_id);
create index on public.notas_fiscais (fornecedor_id);
create index on public.notas_fiscais (created_by);
create index on public.notas_fiscais (obra_id);
create index on public.pagamento_notas (pagamento_id);
create index on public.pagamento_notas (nota_id);
create index on public.pagamento_notas (created_by);
create index on public.pagamento_notas (obra_id);
create index on public.diarios (created_by);
create index on public.fotos (diario_id);
create index on public.fotos (created_by);
create index on public.fotos (obra_id);
create index on public.equipamentos (fornecedor_id);
create index on public.equipamentos (created_by);
create index on public.equipamentos (obra_id);
create index on public.servicos (created_by);
create index on public.servicos (obra_id);
create index on public.servicos_precos (servico_id);
create index on public.servicos_precos (created_by);
create index on public.servicos_precos (obra_id);
create index on public.atividades (servico_id);
create index on public.atividades (created_by);
create index on public.atividades (obra_id);
create index on public.eap_atividades (pai_id);
create index on public.eap_atividades (servico_id);
create index on public.eap_atividades (created_by);
create index on public.eap_atividades (obra_id);
create index on public.obras_calendario (created_by);
create index on public.restricoes (atividade_id);
create index on public.restricoes (created_by);
create index on public.restricoes (obra_id);
create index on public.medicoes (created_by);
create index on public.materiais (created_by);
create index on public.pedidos (material_id);
create index on public.pedidos (fornecedor_id);
create index on public.pedidos (created_by);
create index on public.pedidos (obra_id);
create index on public.pedido_historico (pedido_id);
create index on public.pedido_historico (created_by);
create index on public.pedido_historico (obra_id);
create index on public.insumos (material_id);
create index on public.insumos (created_by);
create index on public.movimentos (insumo_id);
create index on public.movimentos (pedido_id);
create index on public.movimentos (created_by);
create index on public.movimentos (obra_id);
create index on public.empreiteiro_contratos (fornecedor_id);
create index on public.empreiteiro_contratos (created_by);
create index on public.empreiteiro_contratos (obra_id);
create index on public.empreiteiro_itens (contrato_id);
create index on public.empreiteiro_itens (created_by);
create index on public.empreiteiro_itens (obra_id);
create index on public.empreiteiro_boletins (contrato_id);
create index on public.empreiteiro_boletins (created_by);
create index on public.empreiteiro_boletins (obra_id);
create index on public.empreiteiro_boletim_linhas (boletim_id);
create index on public.empreiteiro_boletim_linhas (item_id);
create index on public.empreiteiro_boletim_linhas (created_by);
create index on public.empreiteiro_boletim_linhas (obra_id);
create index on public.pendencias (empresa_id);
create index on public.pendencias (vistoriado_por_id);
create index on public.pendencias (created_by);
create index on public.fvs_modelos (created_by);
create index on public.fvs_vistorias (modelo_id);
create index on public.fvs_vistorias (inspetor_id);
create index on public.fvs_vistorias (created_by);
create index on public.fvs_vistorias (obra_id);
create index on public.nao_conformidades (vistoria_id);
create index on public.nao_conformidades (created_by);
create index on public.gemba_observacoes (created_by);
create index on public.gemba_observacoes (obra_id);
create index on public.membros (created_by);
