import type { EmailSenderPort } from '../ports/email-sender.port';

export class ConsoleEmailSenderAdapter implements EmailSenderPort {
  async sendPasswordReset(input: {
    to: string;
    name: string;
    resetToken: string;
  }): Promise<void> {
    console.info(
      `[EmailSender] Recuperação de senha para ${input.name} (${input.to}): token=${input.resetToken}`,
    );
  }
}
