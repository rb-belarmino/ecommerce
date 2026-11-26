import crypto from 'node:crypto';
import { promisify } from 'node:util';
import type { PasswordHasherPort } from '../ports/password-hasher.port';

const scryptAsync = promisify(crypto.scrypt);
const KEY_LENGTH = 64;

export class ScryptPasswordHasherAdapter implements PasswordHasherPort {
  async hash(password: string): Promise<string> {
    const salt = crypto.randomBytes(16).toString('hex');
    const derived = (await scryptAsync(password, salt, KEY_LENGTH)) as Buffer;
    return `${salt}:${derived.toString('hex')}`;
  }

  async verify(password: string, storedHash: string): Promise<boolean> {
    const [salt, keyHex] = storedHash.split(':');
    if (!salt || !keyHex) return false;
    const expected = Buffer.from(keyHex, 'hex');
    const derived = (await scryptAsync(password, salt, KEY_LENGTH)) as Buffer;
    if (expected.length !== derived.length) return false;
    return crypto.timingSafeEqual(expected, derived);
  }
}
