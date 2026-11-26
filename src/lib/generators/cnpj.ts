/**
 * Gerador de CNPJ válido (com dígitos verificadores corretos), numérico ou
 * alfanumérico (IN RFB nº 2.229/2024).
 * Uso: dados fictícios / mock. NÃO representa um CNPJ de empresa real.
 */
import { parityOf, type ParityOptions } from "./parity"

export type CNPJKind = "numeric" | "alphanumeric"

const DIGITS = "0123456789"
const ALPHANUMERIC = DIGITS + "ABCDEFGHIJKLMNOPQRSTUVWXYZ"

/**
 * Valor de um caractere no cálculo do DV: código ASCII − 48.
 * Dígitos continuam valendo 0–9; letras A–Z valem 17–42.
 */
function charValue(char: string): number {
  return char.charCodeAt(0) - 48
}

/**
 * Calcula um dígito verificador de CNPJ.
 * Os pesos começam em 5 (1º dígito) ou 6 (2º dígito), decrescem até 2 e
 * então voltam para 9. O DV é sempre numérico, mesmo no CNPJ alfanumérico.
 */
function checkDigit(chars: string[]): string {
  let factor = chars.length === 12 ? 5 : 6
  let sum = 0
  for (const char of chars) {
    sum += charValue(char) * factor
    factor = factor === 2 ? 9 : factor - 1
  }
  const rest = sum % 11
  return String(rest < 2 ? 0 : 11 - rest)
}

function randomChars(length: number, charset: string): string[] {
  return Array.from(
    { length },
    () => charset[Math.floor(Math.random() * charset.length)],
  )
}

/** Acrescenta os 2 DVs a uma base de 12 caracteres (raiz + ordem). */
function withCheckDigits(base: string[]): string[] {
  const d1 = checkDigit(base)
  const d2 = checkDigit([...base, d1])
  return [...base, d1, d2]
}

/**
 * Monta os 14 caracteres de um CNPJ: raiz (8) + ordem (4) + 2 DVs.
 * No alfanumérico, raiz e ordem usam 0–9 e A–Z; os DVs são sempre dígitos.
 * Com `headOffice`, a ordem é 0001 (matriz), como no simulador da Receita.
 */
function buildChars(kind: CNPJKind, headOffice: boolean): string[] {
  const charset = kind === "alphanumeric" ? ALPHANUMERIC : DIGITS
  const root = randomChars(8, charset)
  const order = headOffice ? [..."0001"] : randomChars(4, charset)
  return withCheckDigits([...root, ...order])
}

/**
 * Paridade só faz sentido para dígitos: se o primeiro caractere for letra
 * (possível no alfanumérico), ele não atende a uma paridade de início.
 */
function matchesParity(
  chars: string[],
  { startParity, endParity }: ParityOptions,
): boolean {
  const first = chars[0]
  const last = chars[chars.length - 1]
  if (startParity) {
    if (!DIGITS.includes(first)) return false
    if (parityOf(Number(first)) !== startParity) return false
  }
  if (endParity && parityOf(Number(last)) !== endParity) return false
  return true
}

/** Aplica a máscara XX.XXX.XXX/XXXX-XX sobre 14 caracteres. */
export function formatCNPJ(raw: string): string {
  return raw.replace(
    /([0-9A-Z]{2})([0-9A-Z]{3})([0-9A-Z]{3})([0-9A-Z]{4})(\d{2})/,
    "$1.$2.$3/$4-$5",
  )
}

export interface GenerateCNPJOptions extends ParityOptions {
  /** Retorna com máscara quando true (padrão), senão só os caracteres. */
  formatted?: boolean
  /** Numérico (padrão) ou alfanumérico. */
  kind?: CNPJKind
  /** Fixa a ordem em 0001 (matriz) em vez de sortear. */
  headOffice?: boolean
}

/** Gera um CNPJ válido, respeitando o tipo e a paridade pedidos. */
export function generateCNPJ({
  formatted = true,
  kind = "numeric",
  headOffice = false,
  ...parity
}: GenerateCNPJOptions = {}): string {
  let chars = buildChars(kind, headOffice)
  for (let i = 0; i < 2000 && !matchesParity(chars, parity); i++) {
    chars = buildChars(kind, headOffice)
  }
  const raw = chars.join("")
  return formatted ? formatCNPJ(raw) : raw
}

/**
 * Gera as filiais de um CNPJ: mesma raiz (8 primeiros caracteres), ordens
 * 0002, 0003, … e DVs recalculados. Recebe e devolve valores sem máscara.
 */
export function generateBranches(headOffice: string, count: number): string[] {
  const root = [...headOffice.slice(0, 8)]
  return Array.from({ length: count }, (_, i) => {
    const order = [...String(i + 2).padStart(4, "0")]
    return withCheckDigits([...root, ...order]).join("")
  })
}

export type CNPJValidation =
  | { status: "empty" }
  | { status: "incomplete"; length: number }
  | { status: "invalid-chars" }
  | { status: "repeated" }
  | { status: "invalid-check-digits"; expected: string }
  | { status: "valid"; kind: CNPJKind; formatted: string }

/** Remove máscara/espaços e põe em maiúsculas. */
export function normalizeCNPJ(input: string): string {
  return input.replace(/[\s./-]/g, "").toUpperCase()
}

/**
 * Valida um CNPJ numérico ou alfanumérico, com ou sem máscara.
 * Formato: 12 caracteres 0–9/A–Z seguidos de 2 DVs numéricos.
 */
export function validateCNPJ(input: string): CNPJValidation {
  const raw = normalizeCNPJ(input)
  if (raw.length === 0) return { status: "empty" }
  if (!/^[0-9A-Z]{0,12}\d{0,2}$/.test(raw)) return { status: "invalid-chars" }
  if (raw.length < 14) return { status: "incomplete", length: raw.length }
  // Sequências repetidas (00000000000000, 11111111111111…) passam no cálculo
  // do DV mas não são aceitas pela Receita.
  if (/^(.)\1+$/.test(raw)) return { status: "repeated" }

  const expected = withCheckDigits([...raw.slice(0, 12)]).slice(12).join("")
  if (raw.slice(12) !== expected) {
    return { status: "invalid-check-digits", expected }
  }
  return {
    status: "valid",
    kind: /[A-Z]/.test(raw) ? "alphanumeric" : "numeric",
    formatted: formatCNPJ(raw),
  }
}
