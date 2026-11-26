import type { CustomerAddress } from '../domain/entities';
import { addressSchema, updateAddressSchema } from '../domain/validators';
import type { CustomerRepositoryPort } from '../ports/customer-repository.port';

export class AddressesUseCase {
  constructor(private readonly repository: CustomerRepositoryPort) {}

  async list(userId: string): Promise<CustomerAddress[]> {
    return this.repository.listAddresses(userId);
  }

  async create(userId: string, rawInput: unknown): Promise<CustomerAddress> {
    const parsed = addressSchema.parse(rawInput);
    return this.repository.createAddress({
      userId,
      label: parsed.label,
      recipientName: parsed.recipientName,
      postalCode: parsed.postalCode,
      street: parsed.street,
      number: parsed.number,
      complement: parsed.complement ?? null,
      neighborhood: parsed.neighborhood,
      city: parsed.city,
      state: parsed.state,
      isDefault: parsed.isDefault,
    });
  }

  async update(id: string, userId: string, rawInput: unknown): Promise<CustomerAddress> {
    const parsed = updateAddressSchema.parse(rawInput);
    return this.repository.updateAddress(id, userId, parsed);
  }

  async remove(id: string, userId: string): Promise<void> {
    return this.repository.deleteAddress(id, userId);
  }
}
