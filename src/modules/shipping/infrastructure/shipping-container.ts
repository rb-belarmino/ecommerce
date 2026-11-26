import { prisma } from '@/shared/infrastructure/prisma';
import { ShippingAggregator } from '../domain/shipping-aggregator';
import { CorreiosAdapter } from './correios.adapter';
import { MelhorEnvioAdapter } from './melhor-envio.adapter';
import { PrismaShippingItemLookupAdapter } from './prisma-shipping-item-lookup.adapter';

export function createShippingDeps() {
  return {
    aggregator: new ShippingAggregator([new MelhorEnvioAdapter(), new CorreiosAdapter()]),
    itemLookup: new PrismaShippingItemLookupAdapter(prisma),
    originPostalCode: process.env.SHIPPING_ORIGIN_CEP ?? '01001000',
  };
}
