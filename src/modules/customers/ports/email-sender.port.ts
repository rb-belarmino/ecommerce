export interface EmailSenderPort {
  sendPasswordReset(input: { to: string; name: string; resetToken: string }): Promise<void>;
}
