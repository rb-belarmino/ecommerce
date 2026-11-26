import crypto from 'node:crypto';
import { CustomerError } from '../domain/errors';
import {
  confirmPasswordResetSchema,
  requestPasswordResetSchema,
} from '../domain/validators';
import type { CustomerRepositoryPort } from '../ports/customer-repository.port';
import type { EmailSenderPort } from '../ports/email-sender.port';
import type { PasswordHasherPort } from '../ports/password-hasher.port';

function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export class PasswordResetUseCase {
  constructor(
    private readonly repository: CustomerRepositoryPort,
    private readonly hasher: PasswordHasherPort,
    private readonly emailSender: EmailSenderPort,
  ) {}

  async requestReset(rawInput: unknown): Promise<{ ok: true }> {
    const { email } = requestPasswordResetSchema.parse(rawInput);
    const user = await this.repository.findUserByEmail(email);

    if (user) {
      const rawToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = hashToken(rawToken);
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hora

      await this.repository.createPasswordResetToken({
        userId: user.id,
        tokenHash,
        expiresAt,
      });

      await this.emailSender.sendPasswordReset({
        to: user.email,
        name: user.name,
        resetToken: rawToken,
      });
    }

    return { ok: true };
  }

  async confirmReset(rawInput: unknown): Promise<{ ok: true }> {
    const parsed = confirmPasswordResetSchema.parse(rawInput);
    const tokenHash = hashToken(parsed.token);
    const record = await this.repository.findPasswordResetTokenByHash(tokenHash);

    if (!record || record.usedAt !== null || record.expiresAt <= new Date()) {
      throw new CustomerError(
        'VALIDATION_ERROR',
        'Token de recuperação inválido ou expirado.',
      );
    }

    const newHash = await this.hasher.hash(parsed.newPassword);
    await this.repository.consumePasswordResetToken(record.id, record.userId, newHash);

    return { ok: true };
  }
}
