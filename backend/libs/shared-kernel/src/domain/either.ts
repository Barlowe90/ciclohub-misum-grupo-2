/** Resultado de una operación que declara su error (Left) o valor (Right). */
export class Left<L, A> {
  readonly tipo = 'left';

  constructor(readonly value: L) {}

  isLeft(): this is Left<L, A> {
    return true;
  }

  isRight(): this is Right<L, A> {
    return false;
  }
}

export class Right<L, A> {
  readonly tipo = 'right';

  constructor(readonly value: A) {}

  isLeft(): this is Left<L, A> {
    return false;
  }

  isRight(): this is Right<L, A> {
    return true;
  }
}

export type Either<L, A> = Left<L, A> | Right<L, A>;

export function left<L, A = never>(value: L): Either<L, A> {
  return new Left<L, A>(value);
}

export function right<A, L = never>(value: A): Either<L, A> {
  return new Right<L, A>(value);
}
