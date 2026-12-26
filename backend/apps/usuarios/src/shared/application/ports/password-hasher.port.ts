export abstract class PasswordHasher {
  abstract hashear(password: string): Promise<string>;
  abstract verificar(password: string, hash: string): Promise<boolean>;
}
