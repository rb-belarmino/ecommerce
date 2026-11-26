import type { CustomerUser } from '../domain/entities';
import { CustomerError } from '../domain/errors';
import { updateProfileSchema } from '../domain/validators';
import type { CustomerRepositoryPort } from '../ports/customer-repository.port';

export class ProfileUseCase {
  constructor(private readonly repository: CustomerRepositoryPort) {}

  async getProfile(userId: string): Promise<CustomerUser> {
    const user = await this.repository.findUserById(userId);
    if (!user) throw new CustomerError('NOT_FOUND', 'Cliente não encontrado.');
    return user;
  }

  async updateProfile(userId: string, rawInput: unknown): Promise<CustomerUser> {
    const parsed = updateProfileSchema.parse(rawInput);
    return this.repository.updateUserProfile(userId, parsed);
  }
}
