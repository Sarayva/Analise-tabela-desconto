# Changelog

Todas as mudanças relevantes do projeto ficam documentadas aqui. O formato
segue livremente o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/);
o versionamento segue [SemVer](https://semver.org/lang/pt-BR/).

## [2.0.0] - 2026-12-29

Interface refeita. As regras de cálculo do GAP e o formato dos arquivos não
mudaram, e a lista de lojas e os ajustes já salvos no navegador continuam
valendo.

### Adicionado
- As planilhas enviadas ficam salvas no navegador e voltam na próxima visita.
  "Limpar planilhas" apaga a cópia salva.
- Corrigir: contador de inconsistências corrigidas, aviso quando um ajuste cria
  uma inconsistência nova ou sai da faixa de 0% a 100%, e botão para mostrar só
  o que falta corrigir.
- Corrigir: a tabela de qualquer cidade pode ser exportada, não só as que têm
  inconsistência.
- Resumo: gráfico do GAP médio por cidade e distribuição das situações.
- Matriz: valor escrito em cada célula e contorno nas inconsistências.
- Tema escuro.

### Alterado
- As 9 telas do menu viraram 4: Resumo, Comparar, Corrigir e Dados.
- Identidade visual da Farmácias São Paulo, com cor, logo e ícone da marca.
- Os arquivos são enviados só na tela Dados, que também recebe a lista de lojas
  (antes em "Configurações"). As validações foram para Corrigir → Conferência.
- Corrigir não tem mais o "Exportar para Excel" geral, que leva os valores
  originais e se confundia com a exportação da tabela já ajustada.
- Na Matriz e em Categorias ausentes, a exportação deixa de herdar o filtro de
  cidade das outras telas e leva o que está à vista.
- Dependências atualizadas, sem vulnerabilidades conhecidas no `npm audit`
  (Vite 8.4, Vitest 5.1).

### Corrigido
- Um arquivo `.txt` sem nenhuma loja apagava a lista de lojas salva. Agora é
  recusado, e a lista anterior continua valendo.
- Escolher de novo o mesmo arquivo, depois de corrigi-lo, podia não ter efeito.

## [1.3.0] - 2026-10-02

### Adicionado
- Tela "Configurações": a base de lojas passa a mostrar a data e hora do
  último upload e há quantos dias foi enviada, com aviso de "possivelmente
  desatualizada" após 90 dias sem novo upload (prazo configurável em
  `src/config/storeDirectory.ts`).

### Corrigido
- Tela "Configurações": subir um arquivo de lojas inválido apagava a base
  salva no navegador. Agora a base anterior é mantida e só o erro é exibido.
- Nome dos arquivos exportados (tabela completa e dashboard) usava a data em
  UTC: exportações feitas após as 21h (horário de Brasília) saíam com a data
  do dia seguinte. Agora usa a data local.

### Alterado
- Workflow de deploy passa a usar Node 22 (exigido pelo Vitest 5; alinha a CI
  com a imagem do Docker).
- `calude.md` renomeado para `CLAUDE.md`.

## [1.2.0] - 2026-10-02

### Adicionado
- Tela "Ajuste em massa": define um novo GAP (Fidelidade/Limite) para uma
  tabela inteira de uma vez, com pré-visualização do impacto antes de
  aplicar. Ajustes ficam salvos por Cidade + Categoria no navegador, sem
  alterar os arquivos originais, e têm exportação própria para Excel.
- Exportação das tabelas com inconsistência (lista as cidades com pelo
  menos uma inconsistência, pronta para exportar).
- "Visão geral" passa a mostrar o GAP por loja, não só por cidade —
  inclui comparativo lado a lado entre lojas específicas e indicador de
  tendência.
- Filtro de Cidade ganha a Loja como segundo nível, nas telas que dependem
  da seleção.
- Tela "Configurações": a base oficial de lojas (código/nome/cidade) sai
  do fluxo de upload de sessão e passa a ficar salva no navegador — só
  muda quando o usuário sobe um novo arquivo ali (ex.: ao abrir uma loja
  nova), substituindo a base inteira.
- Workflow do GitHub Actions para build, teste e publicação automática no
  GitHub Pages a cada push na `main`.

### Alterado
- Normalização das quebras de linha do projeto para LF (`.gitattributes`),
  evitando divergência CRLF/LF nos diffs.

## [1.1.0] - 2026-09-15

### Adicionado
- Upload de mais de um arquivo por campo (Fidelidade/Limite), permitindo somar
  "lojas de fora" e tabelas adicionais (ex.: Maringá) numa mesma análise.
- Leitura da tabela auxiliar de lojas (Código + Nome da filial) embutida nos
  arquivos de desconto, e da lista oficial de lojas (`.txt`, código/nome/cidade).
- Validação cruzada de atribuição de loja: aponta lojas atribuídas a mais de
  uma tabela de desconto, ou a uma tabela diferente da cidade real segundo a
  lista oficial.
- Correção manual da tabela de uma loja diretamente pelo dashboard (não altera
  os arquivos originais; fica salva no navegador).
- Navegação por menu lateral, substituindo a rolagem única por 7 telas
  (Upload, Visão geral, Ranking de cidades, Análise por categoria, Matriz,
  Categorias ausentes, Tabela detalhada).
- Leitor do relatório de cupons (vendas com desconto excepcional) — ainda não
  conectado à tela, preparação para o cruzamento com o GAP de desconto.
- Número da versão visível no rodapé do menu lateral.

### Corrigido
- Comparação de nome de cidade na validação de loja não reconhecia variações
  como "Paranavaí" x "Paranavai" (acento) ou "Jandaia do Sul" x "Jandaia"
  (forma completa x abreviada), gerando falsos positivos.

## [1.0.0] - 2026-09-14

### Adicionado
- Upload dos arquivos de Desconto Fidelidade e Desconto Limite com detecção e
  mapeamento automático de colunas.
- Validação cruzada dos dois arquivos: duplicados, campos ausentes, percentuais
  fora da faixa, combinações Cidade + Categoria presentes em só um arquivo,
  cidades com grafia divergente.
- Cálculo do GAP (Limite − Fidelidade) e classificação em Inconsistência / Sem
  espaço adicional / Regular.
- Dashboard com KPIs, gráfico de GAP médio por cidade, ranking de cidades e
  análise por categoria.
- Matriz Cidade × Categoria (heatmap de Fidelidade, Limite, GAP e presença) e
  análise de categorias ausentes por cidade.
- Filtros globais (Cidade, Categoria, Situação) com drill-down e navegação por
  breadcrumb.
- Tabela detalhada com busca, ordenação e paginação.
- Exportação para Excel (dados filtrados, ranking de cidades, ranking de
  categorias, inconsistências) em um único arquivo com várias abas.
- Publicação via GitHub Pages, 100% client-side — nenhum arquivo enviado pelo
  usuário sai do navegador.
