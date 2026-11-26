# mock-data-generator

Gerador de dados fictícios (mock data) para testes. Interface web em React.

⚠️ Os documentos gerados são **válidos** (dígitos verificadores corretos), mas
**fictícios** — não correspondem a pessoas ou empresas reais. Use apenas para
testes e desenvolvimento.

## Geradores disponíveis

- **CPF** — com dígitos verificadores válidos
- **CNPJ** — numérico ou alfanumérico, com dígitos verificadores válidos
- **Conta** — banco, agência, conta corrente e dígito verificador

CPF e CNPJ podem ser copiados com máscara (`123.456.789-09`) ou sem, e permitem
escolher a paridade do primeiro e do último dígito (par/ímpar).

### CNPJ

- **Tipo Numérico ou Alfanumérico** — o alfanumérico segue o novo formato da
  Receita Federal (IN RFB nº 2.229/2024): as 12 primeiras posições (raiz +
  ordem) aceitam `0–9` e `A–Z`, e os 2 dígitos verificadores continuam
  numéricos. No cálculo do DV, cada caractere vale o código ASCII − 48
  (`0`–`9` → 0–9, `A`–`Z` → 17–42), com os mesmos pesos e módulo 11 do
  numérico. Ex.: `12.ABC.345/01DE-35`.
  - No alfanumérico a paridade fica oculta: o primeiro caractere pode ser letra,
    que não é par nem ímpar. O último é sempre um dígito.
- **Filiais** — gera até 20 filiais a partir da matriz: a matriz passa a ter
  ordem `0001` e as filiais usam a mesma raiz, com ordens `0002`, `0003`… e DVs
  recalculados. "Copiar todos" copia matriz e filiais, um por linha. A paridade
  escolhida vale só para a matriz.
- **Validar CNPJ** — valida CNPJ numérico ou alfanumérico, com ou sem máscara.
  Indica se é válido e de que tipo, quantos caracteres faltam, formato inválido,
  sequência repetida ou DVs errados (mostrando os corretos).

Os CNPJs alfanuméricos gerados podem ser conferidos no
[Simulador Nacional de CNPJ](https://servicos.receitafederal.gov.br/servico/cnpj-alfa/simular)
da Receita Federal.

## Stack

- [Vite](https://vite.dev/) + React + TypeScript
- [Tailwind CSS v4](https://tailwindcss.com/)
- [shadcn/ui](https://ui.shadcn.com/) usando **Base UI** (não Radix) — preset `base-nova`

## Como rodar localmente

```bash
npm install      # instala as dependências (primeira vez)
npm run dev      # inicia em http://localhost:5173
```

Outros comandos:

```bash
npm run build    # build de produção (type-check + bundle) em dist/
npm run preview  # serve o build de produção localmente
```

## Estrutura

```
src/
├── App.tsx                      # tela principal (tabs CPF / CNPJ / Conta)
├── components/
│   ├── generator-panel.tsx      # painel reutilizável (gerar / copiar / formato /
│   │                            #   paridade / tipo / filiais)
│   ├── cnpj-validator.tsx       # card "Validar CNPJ"
│   ├── bank-account-panel.tsx   # painel da aba Conta
│   └── ui/                      # componentes shadcn (Base UI)
└── lib/
    └── generators/
        ├── cpf.ts               # geração de CPF
        ├── cnpj.ts              # geração (numérico/alfanumérico, filiais) e validação de CNPJ
        ├── parity.ts            # utilitários de paridade
        ├── bank-account.ts      # geração de conta bancária
        └── banks.ts             # lista de bancos
```

## Adicionando novos geradores

1. Crie `src/lib/generators/<tipo>.ts` exportando `generate<Tipo>()` e
   `format<Tipo>()`.
2. Adicione uma aba em `src/App.tsx` reusando `<GeneratorPanel />`, passando
   `generate` e `format`. Opcionais: `variants` (toggle "Tipo"; use
   `parity: false` para esconder a paridade numa variante) e `branches`
   (filiais derivadas do valor gerado).
