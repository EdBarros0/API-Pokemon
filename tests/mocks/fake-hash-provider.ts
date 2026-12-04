import type { IHashProvider } from '@domain/providers/IHashProvider';

// Dublê determinístico e instantâneo: evita o custo de CPU do bcrypt nos testes unitários.
export class FakeHashProvider implements IHashProvider {
  async generateHash(payload: string): Promise<string> {
    return `hashed_${payload}`;
  }

  async compareHash(payload: string, hashed: string): Promise<boolean> {
    return `hashed_${payload}` === hashed;
  }
}
