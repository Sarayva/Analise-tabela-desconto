# Analisador de Descontos

Painel web da **Farmácia São Paulo** que compara o desconto **Fidelidade** (o
praticado) com o desconto **Limite** (o máximo permitido) por loja, cidade e
categoria.

**Acesse:** https://sarayva.github.io/Analise-tabela-desconto/

Os arquivos são lidos no próprio navegador e não são enviados para nenhum
servidor. As planilhas ficam salvas nele, para não precisar enviar de novo a
cada visita.

## Como a análise funciona

O painel calcula o **GAP**, que é o Limite menos a Fidelidade:

| Situação | O que significa |
|-|-|
| Regular | O Limite é maior: ainda há espaço para negociar |
| Sem espaço adicional | Os dois são iguais |
| Inconsistência | A Fidelidade passa do Limite: precisa ser corrigida |

## O que o painel mostra

- **Resumo:** quantas inconsistências há para corrigir, GAP médio por cidade e
  GAP por loja.
- **Comparar:** cidades e categorias lado a lado, matriz Cidade × Categoria e
  categorias ausentes em cada cidade.
- **Corrigir:** ajuste de Fidelidade e Limite registro por registro ou em massa,
  com o progresso da correção e a exportação da tabela de cada cidade. A aba
  Conferência aponta lojas na tabela errada e dados duplicados, ausentes ou fora
  do padrão.
- **Dados:** envio dos arquivos.

Os ajustes ficam salvos no navegador e nunca alteram os arquivos originais.

## Como usar

1. Em **Dados**, envie os arquivos de Desconto Fidelidade e de Desconto Limite
   (`.xlsx`, `.xls` ou `.csv`) e a lista de lojas (`.txt`). Se um desconto
   vier em mais de um arquivo, envie todos juntos: um novo envio substitui o
   anterior.
2. No **Resumo**, veja o que precisa de atenção.
3. Em **Corrigir**, ajuste os descontos e exporte a tabela da cidade, já com os
   ajustes, para substituir a planilha de referência.

O "Exportar para Excel" do Resumo e do Comparar leva os valores originais das
planilhas, sem os ajustes.

## Como rodar

```bash
npm install
npm run dev
```

## Rodando com Docker

```bash
docker compose up --build
```

A aplicação fica disponível em http://localhost:8080. Também é possível construir e
rodar manualmente:

```bash
docker build -t analisador-de-descontos .
docker run -p 8080:80 analisador-de-descontos
```

## Scripts

- `npm run dev` — ambiente de desenvolvimento
- `npm run build` — build de produção
- `npm run test` — testes automatizados (Vitest)
- `npm run lint` — checagem de lint

## Estrutura do projeto

```
src/
  domain/        Regras de negócio puras (cálculo de GAP, classificação, tipos).
                 Sem dependência de React nem de I/O — é a camada mais testada.
  data/          Leitura e parsing dos arquivos (.xlsx/.xls/.csv) e mapeamento de colunas.
  validation/    Validação dos dados carregados (obrigatórios, duplicados, ausências)
                 e geração do relatório de qualidade.
  state/         Estado da aplicação (fluxo de telas, dados processados, filtros ativos).
  components/    Componentes de interface, organizados por área:
    layout/        Menu lateral, título e abas das telas.
    upload/        Tela Dados: envio dos arquivos.
    dashboard/     Resumo, Comparar e Corrigir: gráficos, rankings, matriz e ajustes.
    quality/       Aba Conferência: lojas em tabela errada e qualidade dos dados.
  config/        Valores configuráveis (formatos aceitos, aliases de coluna, limiares).
  export/        Geração dos relatórios exportáveis (.xlsx) a partir dos dados já processados.
```

Dado original enviado pelo usuário nunca é alterado. A normalização, validação e os cálculos
produzem sempre novas estruturas derivadas, mantendo o dado bruto como fonte de verdade.

## Privacidade

As planilhas enviadas, a lista de lojas e os ajustes ficam guardados só no navegador de quem usa
o painel (IndexedDB e `localStorage`). Num computador compartilhado, quem abrir o painel no mesmo
perfil de navegador vê esses dados: use **Dados → Limpar planilhas** ao terminar. A lista de lojas
e os ajustes não são apagados por esse botão.

Os arquivos `.xlsx`/`.csv` de exemplo usados durante o desenvolvimento local ficam na raiz do
projeto, mas são ignorados pelo Git (`.gitignore`) — dados corporativos não são versionados.

## Dependência `xlsx` (SheetJS)

O `xlsx` é instalado pela URL do CDN oficial da SheetJS, não pelo registro do npm: a versão do
npm parou na 0.18.5, que tem vulnerabilidades conhecidas (CVE-2023-30533, CVE-2024-22363).
Por ser instalado via URL, **Dependabot e `npm outdated` não avisam sobre novas versões** —
a revisão é manual.

**Revisão periódica** (antes de cada nova versão do projeto):

1. Ver os avisos de segurança em https://cdn.sheetjs.com/advisories/ e se algum afeta a versão
   instalada (`version` de `node_modules/xlsx` no `package-lock.json`).
2. Ver a versão atual em https://cdn.sheetjs.com/ e em
   https://docs.sheetjs.com/docs/getting-started/installation/nodejs.

**Para atualizar** (substitua `X.Y.Z` pela nova versão):

```bash
npm i --save https://cdn.sheetjs.com/xlsx-X.Y.Z/xlsx-X.Y.Z.tgz
```

1. Confira no diff do `package-lock.json` que só a entrada `node_modules/xlsx` mudou
   (`version`, `resolved` e `integrity`).
2. Reinstale do zero a partir do lock, para validar o hash `integrity`:
   `rm -rf node_modules && npm ci`.
3. Rode `npx tsc -b --noEmit`, `npm run test`, `npm run lint` e `npm run build`, e teste
   manualmente um upload e uma exportação.
4. Faça o commit de `package.json` e `package-lock.json` juntos.

Nunca edite o `integrity` à mão, nunca apague o `package-lock.json` para "destravar" uma
instalação e nunca rode `npm install xlsx` sem a URL (isso instalaria a 0.18.5 do npm).

## Publicação

O site é publicado no GitHub Pages pelo workflow `.github/workflows/deploy.yml`: todo push na
`main` instala as dependências, roda os testes, gera o build e publica. Se os testes ou o
build falharem, nada é publicado e o site continua na versão anterior.

Para acompanhar uma publicação: aba **Actions** do repositório, ou `gh run watch`.

Configuração do repositório da qual o workflow depende (em Settings):

- **Pages → Source:** "GitHub Actions".
- **Environments → github-pages:** a branch `main` precisa estar entre as branches permitidas
  para deploy.

A branch `gh-pages` é do processo manual antigo e não é mais usada para servir o site.
