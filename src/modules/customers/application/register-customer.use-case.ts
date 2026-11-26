import type { CustomerUser } from '../domain/entities';
import { CustomerError } from '../domain/errors';
import { registerSchema } from '../domain/validators';
import type { CartMergerPort } from '../ports/cart-merger.port';
import type { CustomerRepositoryPort } from '../ports/customer-repository.port';
import type { PasswordHasherPort } from '../ports/password-hasher.port';

export class RegisterCustomerUseCase {
  constructor(
    private readonly repository: CustomerRepositoryPort,
    private readonly hasher: PasswordHasherPort,
    private readonly cartMerger?: CartMergerPort,
  ) {}

  async execute(rawInput: unknown, guestSessionToken: string | null = null): Promise<CustomerUser> {
    const parsed = registerSchema.parse(rawInput);

    const existing = await this.repository.findUserByEmail(parsed.email);
    if (existing) {
      throw new CustomerError('CONFLICT', 'E-mail já cadastrado.');
    }

    const passwordHash = await this.hasher.hash(parsed.password);
    const user = await this.repository.createUser({
      name: parsed.name,
      email: parsed.email,
      passwordHash,
      phone: parsed.phone ?? null,
      marketingOptIn: parsed.marketingOptIn,
      role: 'CUSTOMER',
    });

    if (this.cartMerger && guestSessionToken) {
      await this.cartMerger.mergeGuestCartToCustomer(guestSessionToken, user.id);
    }

    return user;
  }
}
