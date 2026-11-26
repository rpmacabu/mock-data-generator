import { useId, useState } from "react";
import { CircleAlert, CircleCheck, X } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Label } from "@/components/ui/label";
import { validateCNPJ, type CNPJValidation } from "@/lib/generators/cnpj";
import { cn } from "@/lib/utils";

/** Mensagem e tom de cada resultado; `null` = nada a mostrar ainda. */
function describe(
  result: CNPJValidation,
): { tone: "ok" | "error" | "muted"; text: string } | null {
  switch (result.status) {
    case "empty":
      return null;
    case "incomplete":
      return {
        tone: "muted",
        text: `${result.length} de 14 caracteres`,
      };
    case "invalid-chars":
      return {
        tone: "error",
        text: "Formato inválido: 12 caracteres (0–9, A–Z) e 2 dígitos verificadores numéricos",
      };
    case "repeated":
      return { tone: "error", text: "Inválido: caracteres todos iguais" };
    case "invalid-check-digits":
      return {
        tone: "error",
        text: `Inválido: dígitos verificadores deveriam ser ${result.expected}`,
      };
    case "valid":
      return {
        tone: "ok",
        text: `Válido · ${result.kind === "alphanumeric" ? "alfanumérico" : "numérico"} · ${result.formatted}`,
      };
  }
}

/** Valida CNPJ numérico ou alfanumérico, com ou sem máscara. */
export function CnpjValidator() {
  const inputId = useId();
  const [value, setValue] = useState("");
  const result = describe(validateCNPJ(value));

  return (
    <Card>
      <CardContent className="space-y-2">
        <Label htmlFor={inputId} className="text-sm text-muted-foreground">
          Validar CNPJ
        </Label>
        <InputGroup className="h-10">
          <InputGroupInput
            id={inputId}
            value={value}
            onChange={(e) => setValue(e.target.value.toUpperCase())}
            placeholder="00.000.000/0000-00 ou 12.ABC.345/01DE-35"
            autoComplete="off"
            spellCheck={false}
            maxLength={24}
            aria-invalid={result?.tone === "error" || undefined}
            aria-describedby={`${inputId}-result`}
            className="font-mono text-base tracking-wider"
          />
          {value && (
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                size="icon-xs"
                onClick={() => setValue("")}
                aria-label="Limpar"
              >
                <X />
              </InputGroupButton>
            </InputGroupAddon>
          )}
        </InputGroup>
        <p
          id={`${inputId}-result`}
          aria-live="polite"
          className={cn(
            "flex min-h-5 items-start gap-1.5 text-sm",
            result?.tone === "ok" && "text-emerald-600 dark:text-emerald-400",
            result?.tone === "error" && "text-destructive",
            result?.tone === "muted" && "text-muted-foreground",
          )}
        >
          {result?.tone === "ok" && <CircleCheck className="mt-0.5 size-4 shrink-0" />}
          {result?.tone === "error" && <CircleAlert className="mt-0.5 size-4 shrink-0" />}
          {result?.text}
        </p>
      </CardContent>
    </Card>
  );
}
