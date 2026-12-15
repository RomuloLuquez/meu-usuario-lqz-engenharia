# Resumo de segurança — fim da Fase 5 (14/12/2026)

O app fala só com o Supabase (o exemplo saiu do código em 14/12/2026). Este é o retrato
de quem vê e quem grava, e de como isso foi conferido.

## O que está pronto

- **Login real** (Supabase Auth). Conta criada pelo navegador nasce `usuario`/`pendente`.
- **Senha:** o servidor exige 8 caracteres com letras e números e recusa senha já vazada na
  internet (plano Pro do Supabase, desde 15/12/2026).
- **Ninguém muda o próprio papel, situação ou módulos** — trava no banco (`privado.travar_perfil`).
- **Conta pendente ou bloqueada não lê nem grava nada**, mesmo sendo membro de obra e com todos
  os módulos ligados: toda regra passa por `privado.meu_papel()`, que só responde para conta `ativo`.
- **Toda tabela tem RLS ligada e regra escrita** (32 tabelas). Nenhuma regra é "todo logado vê tudo".
- **Separação por obra:** Admin mestre e Gerente veem todas; os outros, só as obras em `membros`.
- **Módulos por pessoa:** cada módulo confere `privado.tenho_modulo(...)` no banco, não só no menu.
- **Visitante sem login (anon):** nenhuma permissão em nenhuma tabela nem no schema `privado`.
- **App logado só pode ler, gravar e apagar** (sem TRUNCATE, REFERENCES nem TRIGGER).
- **Arquivos** (buckets `fotos` e `qualidade`): privados, 5 MB, só JPEG/WebP, pasta por obra;
  o endereço da foto vale 1 hora.
- **Regras de negócio no banco** (gatilhos `privado.travar_*`): numeração, datas no fuso de
  Brasília, passos de situação, quem aprova, o que não se edita depois de fechado.

## Como foi conferido

Testes em `supabase/testes/*.sql`, cada um numa transação desfeita (nada fica gravado).
Rodar pelo MCP do Supabase depois de qualquer mudança de permissão.

| Teste | O que prova |
|---|---|
| `perfis.sql` | pendente não se aprova, não vira admin, não liga módulo para si |
| `pendente-bloqueado.sql` | pendente, bloqueado e visitante: 0 linhas, 0 arquivos, nenhuma gravação, nada de TRUNCATE |
| `obras.sql`, `diario.sql`, `fotos.sql`, `equipamentos.sql`, `dinheiro.sql`, `planejamento.sql`, `materiais.sql`, `empreiteiros.sql`, `qualidade.sql`, `fornecedores.sql` | cada perfil, na sua obra e na do vizinho, com e sem o módulo |

## Avisos do painel do Supabase que ficam (de propósito)

Só um, desde 15/12/2026:

1. **Cinco funções de nomes rodam com poder de dono** (`autores_dos_diarios`, `equipe_da_obra`,
   `locadoras_dos_equipamentos`, `nomes_da_qualidade`, `nomes_dos_fornecedores`). Devolvem
   id e nome (a `equipe_da_obra` também o papel, e só para Admin mestre e Gerente), para a tela
   mostrar "quem lançou" sem abrir a ficha completa da pessoa ou da empresa. Todas exigem conta
   ativa; as que recebem uma obra conferem se a pessoa vê aquela obra. Testado: conta pendente
   recebe 0 linhas em todas.

## Anotado para depois (não bloqueia)

- Telas de criar/editar/apagar fornecedor (hoje a tela só lista) — decisão de produto.
- Foto enviada e não usada fica no bucket (arquivo órfão); limpar exige rotina própria.
- Se a pessoa perde um módulo com a tela aberta, a lista volta vazia em vez de "sem acesso".
- App no ar desde 14/12/2026 (https://lqz-engenharia.vercel.app); cadastro aberto com aprovação
  (conta nova nasce pendente). Antes de dado real: a conferência de segurança completa.
