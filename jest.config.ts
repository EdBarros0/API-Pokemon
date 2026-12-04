import type { Config } from 'jest';

const config: Config = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  testMatch: ['**/*.spec.ts', '**/*.test.ts'],
  // Espelha os path aliases do tsconfig.json
  moduleNameMapper: {
    '^@domain/(.*)$': '<rootDir>/src/domain/$1',
    '^@application/(.*)$': '<rootDir>/src/application/$1',
    '^@infrastructure/(.*)$': '<rootDir>/src/infrastructure/$1',
    '^@main/(.*)$': '<rootDir>/src/main/$1',
    '^@tests/(.*)$': '<rootDir>/tests/$1',
  },
  clearMocks: true,
  // Cobertura focada nas regras de negócio (domínio + casos de uso)
  collectCoverageFrom: [
    'src/domain/**/*.ts',
    'src/application/use-cases/**/*.ts',
    '!src/**/*.d.ts',
    '!src/**/index.ts',
    '!src/domain/repositories/**',
    '!src/domain/gateways/**',
    '!src/domain/providers/**',
  ],
  coverageReporters: ['text', 'text-summary', 'lcov'],
  coverageThreshold: {
    global: { branches: 80, functions: 80, lines: 80, statements: 80 },
  },
};

export default config;
