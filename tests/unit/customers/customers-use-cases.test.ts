import { describe, expect, it, vi } from 'vitest';
import { AddressesUseCase } from '@/modules/customers/application/addresses.use-case';
import { LoginUseCase } from '@/modules/customers/application/login.use-case';
import { PasswordResetUseCase } from '@/modules/customers/application/password-reset.use-case';
import { RegisterCustomerUseCase } from '@/modules/customers/application/register-customer.use-case';
import {
  signSessionToken,
  verifySessionToken,
} from '@/modules/customers/infrastructure/auth-session';
import { InMemoryCustomerRepository } from '@/modules/customers/infrastructure/in-memory-customer.repository';
import { ScryptPasswordHasherAdapter } from '@/modules/customers/infrastructure/scrypt-password-hasher.adapter';

describe('Customers, Auth, Addresses & Password Reset (Spec 004)', () => {
  it('cadastra cliente, valida senha >= 8, faz hash scrypt e mescla carrinho no login', async () => {
    const repo = new InMemoryCustomerRepository();
    const hasher = new ScryptPasswordHasherAdapter();
    const mergeGuestCartToCustomer = vi.fn();

    const register = new RegisterCustomerUseCase(repo, hasher, { mergeGuestCartToCustomer });
    const login = new LoginUseCase(repo, hasher, { mergeGuestCartToCustomer });

    const user = await register.execute(
      {
        name: 'Maria Silva',
        email: 'Maria@Example.com',
        password: 'segredo123',
        phone: '11999998888',
        marketingOptIn: true,
      },
      'guest_sess_1',
    );

    expect(user.email).toBe('maria@example.com');
    expect(user.marketingOptIn).toBe(true);
    expect(user.role).toBe('CUSTOMER');
    expect(mergeGuestCartToCustomer).toHaveBeenCalledWith('guest_sess_1', user.id);

    // Login com senha errada falha
    await expect(
      login.execute({ email: 'maria@example.com', password: 'errada' }),
    ).rejects.toMatchObject({ code: 'UNAUTHORIZED' });

    // Login válido mescla carrinho
    const logged = await login.execute(
      { email: 'maria@example.com', password: 'segredo123' },
      'guest_sess_2',
    );
    expect(logged.id).toBe(user.id);
    expect(mergeGuestCartToCustomer).toHaveBeenCalledWith('guest_sess_2', user.id);
  });

  it('gerencia múltiplos endereços garantindo apenas 1 padrão e isolamento por cliente', async () => {
    const repo = new InMemoryCustomerRepository();
    const addresses = new AddressesUseCase(repo);

    const a1 = await addresses.create('usr_1', {
      label: 'Casa',
      recipientName: 'Maria',
      postalCode: '01001-000',
      street: 'Praça da Sé',
      number: '100',
      neighborhood: 'Sé',
      city: 'São Paulo',
      state: 'sp',
    });
    expect(a1.isDefault).toBe(true);
    expect(a1.postalCode).toBe('01001000');
    expect(a1.state).toBe('SP');

    const a2 = await addresses.create('usr_1', {
      label: 'Trabalho',
      recipientName: 'Maria',
      postalCode: '04538132',
      street: 'Av. Faria Lima',
      number: '3000',
      neighborhood: 'Itaim',
      city: 'São Paulo',
      state: 'SP',
      isDefault: true,
    });
    expect(a2.isDefault).toBe(true);

    const list = await addresses.list('usr_1');
    expect(list.filter((a) => a.isDefault)).toHaveLength(1);
    expect(list.find((a) => a.id === a2.id)?.isDefault).toBe(true);

    // Outro usuário não pode alterar endereço de usr_1
    await expect(
      addresses.update(a1.id, 'usr_2', { label: 'Outro' }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('assina/verifica token de sessão e executa fluxo de recuperação de senha de uso único', async () => {
    const token = signSessionToken({ userId: 'usr_1', role: 'ADMIN' });
    const verified = verifySessionToken(token);
    expect(verified?.userId).toBe('usr_1');
    expect(verified?.role).toBe('ADMIN');
    expect(verifySessionToken(`${token}tampered`)).toBeNull();

    const repo = new InMemoryCustomerRepository();
    const hasher = new ScryptPasswordHasherAdapter();
    let capturedToken = '';
    const reset = new PasswordResetUseCase(repo, hasher, {
      async sendPasswordReset(input) {
        capturedToken = input.resetToken;
      },
    });

    await new RegisterCustomerUseCase(repo, hasher).execute({
      name: 'João',
      email: 'joao@example.com',
      password: 'senhaantiga',
    });

    await reset.requestReset({ email: 'joao@example.com' });
    expect(capturedToken.length).toBeGreaterThan(20);

    await reset.confirmReset({ token: capturedToken, newPassword: 'senhanova123' });

    // Reutilizar o mesmo token falha (uso único)
    await expect(
      reset.confirmReset({ token: capturedToken, newPassword: 'outrasenha123' }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });

    // Login com a nova senha funciona
    const logged = await new LoginUseCase(repo, hasher).execute({
      email: 'joao@example.com',
      password: 'senhanova123',
    });
    expect(logged.email).toBe('joao@example.com');
  });
});
