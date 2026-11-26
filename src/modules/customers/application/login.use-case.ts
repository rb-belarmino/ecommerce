import type { CustomerUser } from '../domain/entities';
import { CustomerError } from '../domain/errors';
import { loginSchema } from '../domain/validators';
import type { CartMergerPort } from '../ports/cart-merger.port';
import type { CustomerRepositoryPort } from '../ports/customer-repository.port';
import type { PasswordHasherPort } from '../ports/password-hasher.port';

export class LoginUseCase {
  constructor(
    private readonly repository: CustomerRepositoryPort,
    private readonly hasher: PasswordHasherPort,
    private readonly cartMerger?: CartMergerPort,
  ) {}

  async execute(rawInput: unknown, guestSessionToken: string | null = null): Promise<CustomerUser> {
    const parsed = loginSchema.parse(rawInput);
    const userWithPass = await this.repository.findUserByEmail(parsed.email);

    if (!userWithPass) {
      throw new CustomerError('UNAUTHORIZED', 'E-mail ou senha inválidos.');
    }

    const valid = await this.hasher.verify(parsed.password, userWithPass.passwordHash);
    if (!valid) {
      throw new CustomerError('UNAUTHORIZED', 'E-mail ou senha inválidos.');
    }

    if (this.cartMerger && guestSessionToken) {
      await this.cartMerger.mergeGuestCartToCustomer(guestSessionToken, userWithPass.id);
    }

    return {
      id: userWithPass.id,
      name: userWithPass.name,
      email: userWithPass.email,
      phone: userWithPass.phone,
      marketingOptIn: userWithPass.marketingOptIn,
      role: userWithPass.role,
      createdAt: userWithPass.createdAt,
    };
  }
}
