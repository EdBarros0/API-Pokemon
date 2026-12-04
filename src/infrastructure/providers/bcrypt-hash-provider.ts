import { compare, hash } from 'bcryptjs';
import type { IHashProvider } from '@domain/providers/IHashProvider';

const SALT_ROUNDS = 10;

export class BcryptHashProvider implements IHashProvider {
  generateHash(payload: string): Promise<string> {
    return hash(payload, SALT_ROUNDS);
  }

  compareHash(payload: string, hashed: string): Promise<boolean> {
    return compare(payload, hashed);
  }
}
