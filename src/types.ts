// rusty ts
export type Result<T, E> = { value: T; ok: true } | { error: E; ok: false };
export function Ok<T>(value: T): Result<T, never> {
  return { ok: true, value };
}
export function Err<E>(error: E): Result<never, E> {
  return { ok: false, error };
}
export type Option<T> = { value: T; ok: true } | { ok: false };
export function Some<T>(value: T): Option<T> {
  return { value, ok: true };
}
export function None<T>(): Option<T> {
  return { ok: false };
}
export function panic(error_message: string) {
  throw new Error(error_message);
}
