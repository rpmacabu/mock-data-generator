import { useId, useState } from "react";
import { Copy, Minus, Plus, RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { Parity, ParityOptions } from "@/lib/generators/parity";

/** Combinações de paridade (início × final) oferecidas no toggle. */
const PARITY_COMBOS: {
  key: string;
  label: string;
  start: Parity;
  end: Parity;
}[] = [
  { key: "even-even", label: "Par / Par", start: "even", end: "even" },
  { key: "odd-odd", label: "Ímpar / Ímpar", start: "odd", end: "odd" },
  { key: "even-odd", label: "Par / Ímpar", start: "even", end: "odd" },
  { key: "odd-even", label: "Ímpar / Par", start: "odd", end: "even" },
];

/** Combinação pré-selecionada ao abrir. */
const DEFAULT_PARITY = "even-even";

function parityOptionsFor(comboKey: string | undefined): ParityOptions {
  const combo = PARITY_COMBOS.find((c) => c.key === comboKey);
  return combo ? { startParity: combo.start, endParity: combo.end } : {};
}

/** Opção de variante do gerador (ex.: CNPJ numérico × alfanumérico). */
export interface GeneratorVariant {
  value: string;
  label: string;
  /** false esconde e ignora a paridade nesta variante (padrão: true). */
  parity?: boolean;
}

export interface GenerateRequest extends ParityOptions {
  /** Variante escolhida no toggle "Tipo" (se houver). */
  variant?: string;
  /** Pede um valor de matriz (ex.: CNPJ com ordem 0001), para ter filiais. */
  headOffice?: boolean;
}

/** Limite de filiais geradas por matriz. */
const MAX_BRANCHES = 20;

interface GeneratorPanelProps {
  /** Gera um valor cru (sem máscara) respeitando paridade e variante. */
  generate: (request: GenerateRequest) => string;
  /** Aplica a máscara sobre o valor cru. */
  format: (raw: string) => string;
  /** Variantes oferecidas num toggle "Tipo"; a primeira é a padrão. */
  variants?: GeneratorVariant[];
  /** Quando informado, oferece filiais derivadas do valor gerado (matriz). */
  branches?: (headOffice: string, count: number) => string[];
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success("Copiado");
  } catch {
    toast.error("Não foi possível copiar automaticamente.");
  }
}

export function GeneratorPanel({
  generate,
  format,
  variants,
  branches,
}: GeneratorPanelProps) {
  const switchId = useId();
  // Seleção do toggle de paridade: array vazio = sem restrição (Base UI).
  const [parity, setParity] = useState<string[]>([DEFAULT_PARITY]);
  const [variant, setVariant] = useState(variants?.[0]?.value);
  const [branchCount, setBranchCount] = useState(0);
  const [formatted, setFormatted] = useState(false); // padrão: só números
  const [raw, setRaw] = useState(() =>
    generate({
      ...parityFor(variants?.[0]?.value, DEFAULT_PARITY),
      variant: variants?.[0]?.value,
    }),
  );

  /** A variante aceita paridade? (ex.: CNPJ alfanumérico não aceita). */
  function paritySupported(value: string | undefined) {
    return variants?.find((v) => v.value === value)?.parity !== false;
  }

  /** Paridade efetiva: a seleção guardada só vale se a variante aceitar. */
  function parityFor(value: string | undefined, comboKey: string | undefined) {
    return paritySupported(value) ? parityOptionsFor(comboKey) : {};
  }

  const showParity = paritySupported(variant);

  const show = (value: string) => (formatted ? format(value) : value);
  const display = show(raw);
  const branchValues =
    branches && branchCount > 0 ? branches(raw, branchCount) : [];

  /** Regera o valor principal; os overrides refletem a mudança em curso. */
  function regenerate(overrides: Partial<GenerateRequest> = {}) {
    setRaw(
      generate({
        ...parityFor(overrides.variant ?? variant, parity[0]),
        variant,
        headOffice: branchCount > 0,
        ...overrides,
      }),
    );
  }

  function handleParityChange(next: string[]) {
    setParity(next);
    regenerate(parityFor(variant, next[0]));
  }

  function handleVariantChange(next: string[]) {
    // Sempre há uma variante ativa: ignora o clique que desmarcaria a atual.
    if (!next[0]) return;
    setVariant(next[0]);
    regenerate({ variant: next[0] });
  }

  function handleBranchCountChange(next: number) {
    const count = Math.min(MAX_BRANCHES, Math.max(0, next));
    // Ao ligar as filiais, a matriz passa a ter ordem 0001: gera uma nova.
    if (branchCount === 0 && count > 0) regenerate({ headOffice: true });
    setBranchCount(count);
  }

  function handleCopy() {
    copyText([display, ...branchValues.map(show)].join("\n"));
  }

  return (
    <Card>
      <CardContent className="flex flex-col gap-4">
        {/* Número gerado, com o toggle "Formatado" dentro do mesmo box */}
        <div className="rounded-lg bg-muted border border-black/10 px-3 dark:border-white/10 py-6 space-y-3">
          {branchValues.length > 0 && (
            <span className="block text-center text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Matriz
            </span>
          )}
          <output className="block break-all select-all text-center font-mono text-2xl font-medium tracking-wider tabular-nums sm:text-3xl">
            {display}
          </output>

          <div className="flex items-center justify-center gap-2">
            <Switch
              id={switchId}
              size="xs"
              checked={formatted}
              onCheckedChange={setFormatted}
            />
            <Label
              htmlFor={switchId}
              className="text-sm font-medium text-muted-foreground"
            >
              Formatado
            </Label>
          </div>
        </div>

        {/* Filiais: mesma raiz da matriz, ordens 0002, 0003, … */}
        {branchValues.length > 0 && (
          <ol className="divide-y divide-border rounded-lg border">
            {branchValues.map((value, i) => (
              <li
                key={value}
                className="flex items-center justify-between gap-2 py-1 pr-1 pl-3"
              >
                <span className="shrink-0 text-xs text-muted-foreground">
                  Filial {i + 1}
                </span>
                <span className="min-w-0 flex-1 text-center font-mono text-sm whitespace-nowrap tabular-nums select-all sm:text-base sm:tracking-wider">
                  {show(value)}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8 shrink-0 hover:text-primary"
                  onClick={() => copyText(show(value))}
                  aria-label={`Copiar filial ${i + 1}`}
                >
                  <Copy />
                </Button>
              </li>
            ))}
          </ol>
        )}

        {/* Ações: empilhadas no mobile, lado a lado a partir de sm */}
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button
            size="lg"
            variant="secondary"
            className="sm:flex-1"
            onClick={() => regenerate()}
          >
            <RefreshCw />
            Gerar novamente
          </Button>
          <Button size="lg" className="sm:flex-1" onClick={handleCopy}>
            <Copy />
            {branchValues.length > 0 ? "Copiar todos" : "Copiar"}
          </Button>
        </div>

        {/* Tipo (variantes), quando o gerador oferece mais de uma */}
        {variants && variants.length > 1 && (
          <div className="space-y-2">
            <span className="block text-sm text-muted-foreground">Tipo</span>
            <ToggleGroup
              value={variant ? [variant] : []}
              onValueChange={handleVariantChange}
              size="lg"
              variant="outline"
              className="flex w-full gap-2"
            >
              {variants.map((v) => (
                <ToggleGroupItem
                  key={v.value}
                  value={v.value}
                  className="min-w-0 flex-1 px-2 text-center"
                >
                  {v.label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
        )}

        {/* Quantidade de filiais (só para geradores que suportam) */}
        {branches && (
          <div className="flex items-center justify-between gap-3">
            <div>
              <span className="block text-sm text-muted-foreground">
                Filiais
              </span>
              {branchCount > 0 && showParity && (
                <span className="block text-xs text-muted-foreground/70">
                  Paridade vale só para a matriz
                </span>
              )}
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon"
                onClick={() => handleBranchCountChange(branchCount - 1)}
                disabled={branchCount === 0}
                aria-label="Remover uma filial"
              >
                <Minus />
              </Button>
              <output
                aria-live="polite"
                className="w-8 text-center font-mono text-base tabular-nums"
              >
                {branchCount}
              </output>
              <Button
                variant="outline"
                size="icon"
                onClick={() => handleBranchCountChange(branchCount + 1)}
                disabled={branchCount === MAX_BRANCHES}
                aria-label="Adicionar uma filial"
              >
                <Plus />
              </Button>
            </div>
          </div>
        )}

        {/* Paridade (início × final) em linha; a seleção é mantida ao
            alternar para uma variante sem paridade e volta junto com ela */}
        {showParity && (
          <div className="space-y-2">
            <span className="block text-sm text-muted-foreground">
              Início / Final
            </span>
            <ToggleGroup
              value={parity}
              onValueChange={handleParityChange}
              size="lg"
              variant="outline"
              className="grid w-full grid-cols-2 gap-2 sm:flex"
            >
              {PARITY_COMBOS.map((combo) => (
                <ToggleGroupItem
                  key={combo.key}
                  value={combo.key}
                  className="min-w-0 px-2 text-center sm:flex-1"
                >
                  {combo.label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
