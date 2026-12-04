// O Prisma gera o client em src/generated/prisma junto com o motor nativo (*.so.node).
// O tsc só compila .ts, então o motor é copiado para dist/ para o "node dist/..." funcionar.
import { copyFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const source = 'src/generated/prisma';
const target = 'dist/generated/prisma';

if (!existsSync(source)) {
  console.error('❌ Prisma Client não gerado. Rode "npx prisma generate" antes do build.');
  process.exit(1);
}

mkdirSync(target, { recursive: true });
const engines = readdirSync(source).filter((file) => file.endsWith('.node'));
for (const engine of engines) {
  copyFileSync(join(source, engine), join(target, engine));
}
console.warn(`✅ ${engines.length} motor(es) do Prisma copiado(s) para ${target}`);
