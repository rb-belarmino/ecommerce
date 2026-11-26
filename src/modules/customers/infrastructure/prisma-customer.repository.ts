import { Prisma, type PrismaClient } from '@prisma/client';
import type {
  CustomerAddress,
  CustomerUser,
  CustomerUserWithPassword,
  PasswordResetRecord,
} from '../domain/entities';
import { CustomerError } from '../domain/errors';
import type {
  CreateAddressInput,
  CreateUserInput,
  CustomerRepositoryPort,
} from '../ports/customer-repository.port';

export class PrismaCustomerRepository implements CustomerRepositoryPort {
  constructor(private readonly prisma: PrismaClient) {}

  async findUserByEmail(email: string): Promise<CustomerUserWithPassword | null> {
    return this.prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  }

  async findUserById(id: string): Promise<CustomerUser | null> {
    return this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        marketingOptIn: true,
        role: true,
        createdAt: true,
      },
    });
  }

  async createUser(input: CreateUserInput): Promise<CustomerUser> {
    try {
      return await this.prisma.user.create({
        data: {
          name: input.name,
          email: input.email,
          passwordHash: input.passwordHash,
          phone: input.phone ?? null,
          marketingOptIn: input.marketingOptIn,
          role: input.role,
        },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          marketingOptIn: true,
          role: true,
          createdAt: true,
        },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new CustomerError('CONFLICT', 'E-mail já cadastrado.');
      }
      throw error;
    }
  }

  async updateUserProfile(
    userId: string,
    input: { name: string; phone?: string | null; marketingOptIn?: boolean },
  ): Promise<CustomerUser> {
    return this.prisma.user.update({
      where: { id: userId },
      data: {
        name: input.name,
        ...(input.phone !== undefined ? { phone: input.phone } : {}),
        ...(input.marketingOptIn !== undefined ? { marketingOptIn: input.marketingOptIn } : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        marketingOptIn: true,
        role: true,
        createdAt: true,
      },
    });
  }

  async updateUserPassword(userId: string, passwordHash: string): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    });
  }

  async listAddresses(userId: string): Promise<CustomerAddress[]> {
    return this.prisma.address.findMany({
      where: { userId },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async findAddressById(id: string): Promise<CustomerAddress | null> {
    return this.prisma.address.findUnique({ where: { id } });
  }

  async createAddress(input: CreateAddressInput): Promise<CustomerAddress> {
    return this.prisma.$transaction(async (tx) => {
      const existingCount = await tx.address.count({ where: { userId: input.userId } });
      const shouldBeDefault = existingCount === 0 ? true : input.isDefault;

      if (shouldBeDefault) {
        await tx.address.updateMany({
          where: { userId: input.userId, isDefault: true },
          data: { isDefault: false },
        });
      }

      return tx.address.create({
        data: {
          userId: input.userId,
          label: input.label,
          recipientName: input.recipientName,
          postalCode: input.postalCode,
          street: input.street,
          number: input.number,
          complement: input.complement ?? null,
          neighborhood: input.neighborhood,
          city: input.city,
          state: input.state,
          isDefault: shouldBeDefault,
        },
      });
    });
  }

  async updateAddress(
    id: string,
    userId: string,
    input: Partial<Omit<CreateAddressInput, 'userId'>>,
  ): Promise<CustomerAddress> {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.address.findFirst({ where: { id, userId } });
      if (!existing) throw new CustomerError('NOT_FOUND', 'Endereço não encontrado.');

      if (input.isDefault) {
        await tx.address.updateMany({
          where: { userId, isDefault: true },
          data: { isDefault: false },
        });
      }

      return tx.address.update({
        where: { id },
        data: input,
      });
    });
  }

  async deleteAddress(id: string, userId: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const existing = await tx.address.findFirst({ where: { id, userId } });
      if (!existing) throw new CustomerError('NOT_FOUND', 'Endereço não encontrado.');

      await tx.address.delete({ where: { id } });
      if (existing.isDefault) {
        const next = await tx.address.findFirst({
          where: { userId },
          orderBy: { createdAt: 'desc' },
        });
        if (next) {
          await tx.address.update({ where: { id: next.id }, data: { isDefault: true } });
        }
      }
    });
  }

  async createPasswordResetToken(input: {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<PasswordResetRecord> {
    return this.prisma.passwordResetToken.create({ data: input });
  }

  async findPasswordResetTokenByHash(tokenHash: string): Promise<PasswordResetRecord | null> {
    return this.prisma.passwordResetToken.findUnique({ where: { tokenHash } });
  }

  async consumePasswordResetToken(
    tokenId: string,
    userId: string,
    newPasswordHash: string,
  ): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.passwordResetToken.update({
        where: { id: tokenId },
        data: { usedAt: new Date() },
      }),
      this.prisma.user.update({
        where: { id: userId },
        data: { passwordHash: newPasswordHash },
      }),
    ]);
  }
}
