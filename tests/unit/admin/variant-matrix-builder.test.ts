import { describe, expect, it } from 'vitest';
import {
  buildAttributeCombinations,
  mergeVariantMatrix,
  parseReaisToCents,
  slugifyText,
} from '@/app/(admin)/admin/products/new/variant-matrix-builder';

describe('variant-matrix-builder', () => {
  it('gera slug em kebab-case removendo acentos', () => {
    expect(slugifyText('Camiseta Básica Algodão 100%')).toBe('camiseta-basica-algodao-100');
  });

  it('converte valores em reais com vírgula ou ponto para centavos', () => {
    expect(parseReaisToCents('99,90')).toBe(9990);
    expect(parseReaisToCents('1.299,50')).toBe(129950);
    expect(parseReaisToCents('49.90')).toBe(4990);
    expect(parseReaisToCents('0')).toBeNull();
  });

  it('gera produto cartesiano de combinações e preserva edições ao regenerar', () => {
    const groups = [
      {
        attributeId: 'cor',
        attributeName: 'Cor',
        values: [
          { id: 'v-azul', value: 'Azul', slug: 'azul' },
          { id: 'v-preto', value: 'Preto', slug: 'preto' },
        ],
      },
      {
        attributeId: 'tam',
        attributeName: 'Tamanho',
        values: [
          { id: 'v-p', value: 'P', slug: 'p' },
          { id: 'v-m', value: 'M', slug: 'm' },
        ],
      },
    ];

    const combos = buildAttributeCombinations(groups);
    expect(combos).toHaveLength(4);

    const first = mergeVariantMatrix([], groups, 'camiseta');
    expect(first.map((r) => r.sku)).toEqual([
      'CAMISETA-AZUL-P',
      'CAMISETA-AZUL-M',
      'CAMISETA-PRETO-P',
      'CAMISETA-PRETO-M',
    ]);

    first[0].priceReais = '149,90';
    first[0].initialStock = '15';

    const regenerated = mergeVariantMatrix(first, groups, 'camiseta');
    expect(regenerated[0].priceReais).toBe('149,90');
    expect(regenerated[0].initialStock).toBe('15');
  });
});
