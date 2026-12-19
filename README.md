# Quanto Custa · Isenção Fiscal

Página de transparência sobre **incentivos e renúncias fiscais** concedidos a
empresas no Brasil, parte do projeto [Quanto Custa](https://quantocustaum.com/).

Mostra, empresa por empresa e programa por programa, quanto de **IRPJ** (Imposto
de Renda da Pessoa Jurídica) e **CSLL** (Contribuição Social sobre o Lucro
Líquido) cada empresa deixou de pagar por meio de incentivos, isenções e
reduções fiscais previstos em lei.

🔗 **Site:** https://quantocustaum.com/isencao-fiscal/

## Fonte dos dados

- **Órgão:** Receita Federal do Brasil
- **Conjunto:** Renúncias Fiscais de Tributos Federais
- **Arquivo:** `(ECF) Renúncia de IRPJ e CSLL`
- **Portal:** https://dados.gov.br/dados/conjuntos-dados/renuncias-fiscais-de-tributos-federais
- **Licença dos dados:** CC-BY (Receita Federal)
- **Período coberto:** 2015 a 2025
- **Periodicidade de atualização na fonte:** semestral

A ECF (Escrituração Contábil Fiscal) é a declaração anual em que cada empresa
informa os valores desonerados por cada programa de incentivo.

## Como os dados foram preparados

O CSV oficial da Receita (`renuncia-irpj-csll-ecf.csv`, separador `|`) foi
agregado por CNPJ, somando as ~24 colunas de valor (um programa cada) por
empresa, por ano e por programa. O resultado foi dividido em:

- `docs/dados/resumo.json` — totais nacionais, por ano, por programa e top 50 empresas.
- `docs/dados/empresas.json` — lista de todas as empresas para busca e ranking.
- `docs/dados/det/NN.json` — detalhe por empresa (programa × ano), carregado sob
  demanda, repartido pelos 2 primeiros dígitos do CNPJ.

Valores em **reais nominais** (do ano da declaração), sem correção pela inflação.

## O que "desonerado/renunciado" significa

É o imposto que a empresa **deixou de pagar dentro da lei**, por causa de um
incentivo fiscal. Não é dívida, não é sonegação e não é irregularidade. O
objetivo é dar transparência a quem recebe esses benefícios e quanto eles
custam ao país em arrecadação.

## Estrutura

```
docs/
  index.html        página
  isencao.css       estilo
  app.js            lógica
  dados/            dados agregados (JSON)
  marca/            identidade visual compartilhada
  vendor/           Chart.js
  doacao.js         componente de apoio (Pix)
```

## Projeto

Projeto independente de transparência, sem vínculo com a Receita Federal ou
qualquer órgão público. Código aberto.
