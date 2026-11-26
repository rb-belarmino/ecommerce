/**
 * Formata um valor inteiro em centavos para moeda brasileira (BRL).
 */
export function formatBrlFromCents(cents: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(cents / 100);
}
