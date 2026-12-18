export abstract class PasswordHasher {
  abstract verificar(password: string, hash: string): Promise<boolean>;
}
