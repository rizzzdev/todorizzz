import bcrypt from 'bcrypt';
import type { PasswordHasherPort } from './hasher.port';

const BCRYPT_COST_FACTOR = 12;

export class BcryptPasswordHasherAdapter implements PasswordHasherPort {
  async hash(password: string): Promise<string> {
    return await bcrypt.hash(password, BCRYPT_COST_FACTOR);
  }

  async verify(password: string, hash: string): Promise<boolean> {
    try {
      return await bcrypt.compare(password, hash);
    } catch {
      return false;
    }
  }
}
