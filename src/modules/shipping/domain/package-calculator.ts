import type { PackageDimensions } from './entities';

export interface ShippableItemDimensions {
  weightGrams: number;
  heightCm: number;
  widthCm: number;
  lengthCm: number;
  quantity: number;
}

/**
 * Consolida peso e dimensões equivalentes com pisos mínimos padrão (Correios).
 */
export function calculatePackageDimensions(items: ShippableItemDimensions[]): PackageDimensions {
  let totalWeightGrams = 0;
  let totalVolumeCm3 = 0;

  for (const item of items) {
    totalWeightGrams += item.weightGrams * item.quantity;
    totalVolumeCm3 += item.heightCm * item.widthCm * item.lengthCm * item.quantity;
  }

  const cubeSide = Math.ceil(Math.cbrt(Math.max(1, totalVolumeCm3)));
  return {
    weightGrams: Math.max(300, totalWeightGrams),
    heightCm: Math.max(2, cubeSide),
    widthCm: Math.max(11, cubeSide),
    lengthCm: Math.max(16, cubeSide),
  };
}
