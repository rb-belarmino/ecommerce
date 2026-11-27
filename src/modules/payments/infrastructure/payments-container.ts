import { prisma } from '@/shared/infrastructure/prisma';
import { MercadoPagoAdapter } from './mercado-pago.adapter';
import { OrderModulePaymentAdapter } from './order-module-payment.adapter';
import { PrismaPaymentRepository } from './prisma-payment.repository';

export function createPaymentsDeps() {
  return {
    repository: new PrismaPaymentRepository(prisma),
    gateway: new MercadoPagoAdapter(),
    orderPort: new OrderModulePaymentAdapter(),
    appUrl: process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000',
  };
}
