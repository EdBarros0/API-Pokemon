import { randomUUID } from 'node:crypto';

export const TRAINER_ROLES = ['TRAINER', 'GYM_LEADER', 'ADMIN'] as const;
export type TrainerRole = (typeof TRAINER_ROLES)[number];

export interface TrainerAccountProps {
  id: string;
  name: string;
  email: string;
  city: string;
  password: string | null;
  role: TrainerRole;
  createdAt: Date;
}

export interface CreateTrainerAccountProps {
  name: string;
  email: string;
  city: string;
  password: string;
}

/**
 * Visão de "conta" do treinador usada pela autenticação (Entrega 3).
 * A entidade Trainer da Entrega 2 continua intacta; esta classe concentra
 * as regras de acesso: papel padrão, troca de papel e credenciais.
 */
export class TrainerAccount {
  private constructor(private readonly props: TrainerAccountProps) {}

  // Autocadastro: o papel é sempre TRAINER, independente do que o cliente enviar.
  static create(data: CreateTrainerAccountProps): TrainerAccount {
    return new TrainerAccount({
      id: randomUUID(),
      name: data.name.trim(),
      email: data.email.trim().toLowerCase(),
      city: data.city.trim(),
      password: data.password,
      role: 'TRAINER',
      createdAt: new Date(),
    });
  }

  static restore(props: TrainerAccountProps): TrainerAccount {
    return new TrainerAccount({ ...props });
  }

  get id(): string {
    return this.props.id;
  }

  get name(): string {
    return this.props.name;
  }

  get email(): string {
    return this.props.email;
  }

  get city(): string {
    return this.props.city;
  }

  get password(): string | null {
    return this.props.password;
  }

  get role(): TrainerRole {
    return this.props.role;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  // Treinadores criados pela rota antiga POST /trainers não possuem senha.
  hasCredentials(): boolean {
    return this.props.password !== null && this.props.password.length > 0;
  }

  isAdmin(): boolean {
    return this.props.role === 'ADMIN';
  }

  changeRole(role: TrainerRole): void {
    if (!TRAINER_ROLES.includes(role)) {
      throw new Error(`Papel inválido: ${String(role)}`);
    }
    this.props.role = role;
  }

  changePassword(hashedPassword: string): void {
    if (!hashedPassword) {
      throw new Error('A senha criptografada não pode ser vazia');
    }
    this.props.password = hashedPassword;
  }
}
