# Conferência de segurança — 15/12/2026

App: https://lqz-engenharia.vercel.app · Banco: Supabase (plano Pro) · Código: GitHub.
Feita de fora (como um estranho na internet) e de dentro (como cada tipo de conta).
Nada foi mudado durante a conferência; os testes no banco rodaram em transação desfeita.

## Nota: 9 de 10

Os dados estão bem trancados. A conferência deu 8,5; com as proteções de navegador no ar
(item 2, resolvido em 15/12/2026) foi a 9. O que falta para 9,5 é o repositório privado
(item 1): o Rômulo decidiu seguir assim por ora, em 15/12/2026, porque não há segredo nem
dado real no repositório.

## O que passou

| Conferência | Resultado |
|---|---|
| Segredo no site publicado (chave secreta, senha, token) | nenhum; só o endereço e a chave **pública** do Supabase, que são públicos por natureza |
| Segredo em toda a história do GitHub (28 envios) | nenhum; `.env.local` nunca foi enviado |
| Arquivos internos pelo site (`.env`, `.git`, `package.json`, migrations) | todos 404 |
| Estranho sem login lendo as 32 tabelas pela internet | recusado em todas (401) |
| Estranho sem login gravando | recusado (42501) |
| Estranho listando arquivos ou abrindo foto por link público | nada (buckets privados) |
| Estranho chamando as funções do banco | recusado |
| Pessoa da APTO302, com todos os módulos, lendo dados de outras obras | 0 linhas em todas as 21 tabelas com obra; 0 arquivos |
| Pessoa da APTO302 gravando, editando ou apagando na EMLR | recusado / 0 linhas |
| Pessoa se pondo sozinha em outra obra | recusado |
| Cliente da APTO302 | vê só as fotos liberadas ao cliente da própria obra; nada de dinheiro, diário ou cronograma |
| Conta pendente ou bloqueada | não lê nem grava nada; não se aprova (teste de 15/12) |
| Senha | 8+ caracteres, letras e números, senha vazada recusada |
| Login anônimo e por telefone | desligados |
| Cadastro novo | aberto, mas nasce pendente e confirma o e-mail |
| Site só em HTTPS | sim (http vira https; HSTS ligado) |
| Código que injeta HTML cru (risco de XSS) | nenhum |
| Pacotes com falha conhecida (`npm audit`) | 0 |
| Cópia de segurança do banco | diária, 7 dias (Pro) |

## O que precisa de atenção

| # | Gravidade | O que é | Como resolver | Quem |
|---|---|---|---|---|
| 1 | Média | **O repositório do GitHub está público.** Qualquer pessoa lê o código, as regras do banco, os documentos do projeto e o e-mail de autor dos envios. Não há senha nem dado real lá, mas não há motivo para ficar aberto. | GitHub → repositório → **Settings** → **Danger Zone** → **Change visibility** → **Private**. A Vercel continua publicando normalmente. Aceito por ora (15/12/2026). | Rômulo |
| 2 | ✅ Resolvido | **O site não mandava as proteções de navegador** (impedir que outro site "embrulhe" o app numa moldura para enganar cliques, e afins). | Cabeçalhos no `vercel.json`, no ar desde 15/12/2026. | Agente |
| 3 | Baixa | **Conta de teste ativa** ("Teste Engenheiro", Usuário). | Antes de dado real: bloquear a conta na tela Equipe. | Rômulo |
| 4 | Baixa | **Dados de exemplo misturados com testes** (pendência #7, diário, vínculo, NC-005 etc.). | Antes de dado real: decidir se começa limpo ou mantém o exemplo. | Rômulo decide |
| 5 | Opcional | **Login em duas etapas** (código no celular) para o Admin mestre. | Exige uma tela nova no app. | Decisão do Rômulo |
| 6 | Opcional | **Captcha** no cadastro e na entrada, contra robôs. | Painel do Supabase + ajuste no app. | Decisão do Rômulo |

## Avisos do painel do Supabase

Só um, intencional: as cinco funções de nomes (ver `RESUMO-SEGURANCA.md`).
