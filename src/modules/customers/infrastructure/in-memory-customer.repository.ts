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

export class InMemoryCustomerRepository implements CustomerRepositoryPort {
  private users: CustomerUserWithPassword[] = [];
  private addresses: CustomerAddress[] = [];
  private resetTokens: PasswordResetRecord[] = [];
  private seq = 1;

  private nextId(prefix: string): string {
    return `${prefix}_${this.seq++}`;
  }

  private toPublicUser(u: CustomerUserWithPassword): CustomerUser {
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      phone: u.phone,
      marketingOptIn: u.marketingOptIn,
      role: u.role,
      createdAt: u.createdAt,
    };
  }

  async findUserByEmail(email: string): Promise<CustomerUserWithPassword | null> {
    return this.users.find((u) => u.email === email.toLowerCase()) ?? null;
  }

  async findUserById(id: string): Promise<CustomerUser | null> {
    const u = this.users.find((item) => item.id === id);
    return u ? this.toPublicUser(u) : null;
  }

  async createUser(input: CreateUserInput): Promise<CustomerUser> {
    if (this.users.some((u) => u.email === input.email)) {
      throw new CustomerError('CONFLICT', 'E-mail já cadastrado.');
    }
    const user: CustomerUserWithPassword = {
      id: this.nextId('usr'),
      name: input.name,
      email: input.email,
      passwordHash: input.passwordHash,
      phone: input.phone ?? null,
      marketingOptIn: input.marketingOptIn,
      role: input.role,
      createdAt: new Date(),
    };
    this.users.push(user);
    return this.toPublicUser(user);
  }

  async updateUserProfile(
    userId: string,
    input: { name: string; phone?: string | null; marketingOptIn?: boolean },
  ): Promise<CustomerUser> {
    const user = this.users.find((u) => u.id === userId);
    if (!user) throw new CustomerError('NOT_FOUND', 'Usuário não encontrado.');
    user.name = input.name;
    if (input.phone !== undefined) user.phone = input.phone;
    if (input.marketingOptIn !== undefined) user.marketingOptIn = input.marketingOptIn;
    return this.toPublicUser(user);
  }

  async updateUserPassword(userId: string, passwordHash: string): Promise<void> {
    const user = this.users.find((u) => u.id === userId);
    if (!user) throw new CustomerError('NOT_FOUND', 'Usuário não encontrado.');
    user.passwordHash = passwordHash;
  }

  async listAddresses(userId: string): Promise<CustomerAddress[]> {
    return this.addresses.filter((a) => a.userId === userId);
  }

  async findAddressById(id: string): Promise<CustomerAddress | null> {
    return this.addresses.find((a) => a.id === id) ?? null;
  }

  async createAddress(input: CreateAddressInput): Promise<CustomerAddress> {
    const existing = this.addresses.filter((a) => a.userId === input.userId);
    const shouldBeDefault = existing.length === 0 ? true : input.isDefault;
    if (shouldBeDefault) {
      for (const a of existing) a.isDefault = false;
    }

    const address: CustomerAddress = {
      id: this.nextId('addr'),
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
    };
    this.addresses.push(address);
    return { ...address };
  }

  async updateAddress(
    id: string,
    userId: string,
    input: Partial<Omit<CreateAddressInput, 'userId'>>,
  ): Promise<CustomerAddress> {
    const address = this.addresses.find((a) => a.id === id && a.userId === userId);
    if (!address) throw new CustomerError('NOT_FOUND', 'Endereço não encontrado.');

    if (input.isDefault) {
      for (const a of this.addresses) {
        if (a.userId === userId) a.isDefault = false;
      }
    }

    Object.assign(address, input);
    return { ...address };
  }

  async deleteAddress(id: string, userId: string): Promise<void> {
    const idx = this.addresses.findIndex((a) => a.id === id && a.userId === userId);
    if (idx === -1) throw new CustomerError('NOT_FOUND', 'Endereço não encontrado.');
    const [removed] = this.addresses.splice(idx, 1);
    if (removed.isDefault) {
      const nextDefault = this.addresses.find((a) => a.userId === userId);
      if (nextDefault) nextDefault.isDefault = true;
    }
  }

  async createPasswordResetToken(input: {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<PasswordResetRecord> {
    const record: PasswordResetRecord = {
      id: this.nextId('rst'),
      userId: input.userId,
      tokenHash: input.tokenHash,
      expiresAt: input.expiresAt,
      usedAt: null,
    };
    this.resetTokens.push(record);
    return record;
  }

  async findPasswordResetTokenByHash(tokenHash: string): Promise<PasswordResetRecord | null> {
    return this.resetTokens.find((t) => t.tokenHash === tokenHash) ?? null;
  }

  async consumePasswordResetToken(
    tokenId: string,
    userId: string,
    newPasswordHash: string,
  ): Promise<void> {
    const token = this.resetTokens.find((t) => t.id === tokenId);
    if (token) token.usedAt = new Date();
    await this.updateUserPassword(userId, newPasswordHash);
  }
}
