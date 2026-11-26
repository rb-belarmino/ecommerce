import type {
  CustomerAddress,
  CustomerUser,
  CustomerUserWithPassword,
  PasswordResetRecord,
  UserRole,
} from '../domain/entities';

export interface CreateUserInput {
  name: string;
  email: string;
  passwordHash: string;
  phone?: string | null;
  marketingOptIn: boolean;
  role: UserRole;
}

export interface CreateAddressInput {
  userId: string;
  label: string;
  recipientName: string;
  postalCode: string;
  street: string;
  number: string;
  complement?: string | null;
  neighborhood: string;
  city: string;
  state: string;
  isDefault: boolean;
}

export interface CustomerRepositoryPort {
  findUserByEmail(email: string): Promise<CustomerUserWithPassword | null>;
  findUserById(id: string): Promise<CustomerUser | null>;
  createUser(input: CreateUserInput): Promise<CustomerUser>;
  updateUserProfile(
    userId: string,
    input: { name: string; phone?: string | null; marketingOptIn?: boolean },
  ): Promise<CustomerUser>;
  updateUserPassword(userId: string, passwordHash: string): Promise<void>;

  listAddresses(userId: string): Promise<CustomerAddress[]>;
  findAddressById(id: string): Promise<CustomerAddress | null>;
  createAddress(input: CreateAddressInput): Promise<CustomerAddress>;
  updateAddress(
    id: string,
    userId: string,
    input: Partial<Omit<CreateAddressInput, 'userId'>>,
  ): Promise<CustomerAddress>;
  deleteAddress(id: string, userId: string): Promise<void>;

  createPasswordResetToken(input: {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<PasswordResetRecord>;
  findPasswordResetTokenByHash(tokenHash: string): Promise<PasswordResetRecord | null>;
  consumePasswordResetToken(tokenId: string, userId: string, newPasswordHash: string): Promise<void>;
}
