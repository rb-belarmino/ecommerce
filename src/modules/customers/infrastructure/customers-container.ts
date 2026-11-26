import { prisma } from '@/shared/infrastructure/prisma';
import { CartModuleMergerAdapter } from './cart-module-merger.adapter';
import { ConsoleEmailSenderAdapter } from './console-email-sender.adapter';
import { PrismaCustomerRepository } from './prisma-customer.repository';
import { ScryptPasswordHasherAdapter } from './scrypt-password-hasher.adapter';

export function createCustomersDeps() {
  return {
    repository: new PrismaCustomerRepository(prisma),
    hasher: new ScryptPasswordHasherAdapter(),
    emailSender: new ConsoleEmailSenderAdapter(),
    cartMerger: new CartModuleMergerAdapter(),
  };
}
