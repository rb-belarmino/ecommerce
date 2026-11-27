import { Prisma, type PrismaClient } from '@prisma/client';
import type {
  PaymentMethod,
  PaymentStatus,
  PaymentTransaction,
} from '../domain/entities';
import type {
  CreatePaymentTransactionInput,
  PaymentRepositoryPort,
} from '../ports/payment-repository.port';

export class PrismaPaymentRepository implements PaymentRepositoryPort {
  constructor(private readonly prisma: PrismaClient) {}

  async listByOrderId(orderId: string): Promise<PaymentTransaction[]> {
    return this.prisma.paymentTransaction.findMany({
      where: { orderId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findPendingByOrderAndMethod(
    orderId: string,
    method: PaymentMethod,
  ): Promise<PaymentTransaction | null> {
    return this.prisma.paymentTransaction.findFirst({
      where: { orderId, method, status: 'PENDING' },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findByExternalPaymentId(externalPaymentId: string): Promise<PaymentTransaction | null> {
    return this.prisma.paymentTransaction.findFirst({
      where: { externalPaymentId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createTransaction(input: CreatePaymentTransactionInput): Promise<PaymentTransaction> {
    return this.prisma.paymentTransaction.create({
      data: {
        orderId: input.orderId,
        provider: input.provider,
        method: input.method,
        externalPaymentId: input.externalPaymentId,
        status: 'PENDING',
        amountCents: input.amountCents,
        pixCopyPaste: input.pixCopyPaste,
        pixQrCodeBase64: input.pixQrCodeBase64,
        checkoutUrl: input.checkoutUrl,
        rawPayload: input.rawPayload,
      },
    });
  }

  async updateTransactionStatus(
    id: string,
    status: PaymentStatus,
  ): Promise<PaymentTransaction> {
    return this.prisma.paymentTransaction.update({
      where: { id },
      data: { status },
    });
  }

  async recordWebhookEventIfNew(input: {
    provider: string;
    externalEventId: string;
    eventType: string;
  }): Promise<boolean> {
    try {
      await this.prisma.webhookEvent.create({
        data: {
          provider: input.provider,
          externalEventId: input.externalEventId,
          eventType: input.eventType,
        },
      });
      return true;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        return false;
      }
      throw error;
    }
  }
}
