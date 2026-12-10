// Offline stand-in for `jsr:@std/assert@1.0.8`.
//
// CI and normal developer machines fetch the real package from jsr.io. Sandboxes
// and air-gapped networks cannot reach jsr.io, which made the whole Edge Function
// suite unrunnable there. `scripts/dev/deno-test.sh` wires this file in through an
// import map so the same tests still run with the same assertion semantics.
//
// Keep this faithful: only the helpers the suite imports are provided.

export class AssertionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AssertionError";
  }
}

function repr(value: unknown): string {
  if (typeof value === "string") return JSON.stringify(value);
  if (value instanceof Error) return `${value.name}: ${value.message}`;
  try {
    return JSON.stringify(value) ?? String(value);
  } catch {
    return String(value);
  }
}

function equal(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, i) => equal(item, b[i]));
  }
  if (a instanceof Set && b instanceof Set) {
    if (a.size !== b.size) return false;
    for (const value of a) if (!b.has(value)) return false;
    return true;
  }
  const left = a as Record<string, unknown>;
  const right = b as Record<string, unknown>;
  const keys = Object.keys(left);
  if (keys.length !== Object.keys(right).length) return false;
  return keys.every((key) => Object.prototype.hasOwnProperty.call(right, key) && equal(left[key], right[key]));
}

export function assertEquals<T>(actual: T, expected: T, msg?: string): void {
  if (!equal(actual, expected)) {
    throw new AssertionError(
      msg ?? `Values are not equal.\n  actual:   ${repr(actual)}\n  expected: ${repr(expected)}`,
    );
  }
}

type ErrorConstructor<E extends Error> = new (...args: never[]) => E;

function checkError(error: unknown, errorClass?: unknown, msgIncludes?: string, label = "assert"): void {
  if (typeof errorClass === "function" && !(error instanceof (errorClass as ErrorConstructor<Error>))) {
    throw new AssertionError(`${label}: wrong error type, got ${repr(error)}`);
  }
  if (msgIncludes !== undefined) {
    const message = error instanceof Error ? error.message : String(error);
    if (!message.includes(msgIncludes)) {
      throw new AssertionError(`${label}: message ${repr(message)} does not include ${repr(msgIncludes)}`);
    }
  }
}

export function assertThrows<E extends Error = Error>(
  fn: () => unknown,
  errorClass?: ErrorConstructor<E>,
  msgIncludes?: string,
  msg?: string,
): E {
  try {
    fn();
  } catch (error) {
    checkError(error, errorClass, msgIncludes, msg ?? "assertThrows");
    return error as E;
  }
  throw new AssertionError(msg ?? "Expected function to throw, but it returned normally");
}

export async function assertRejects<E extends Error = Error>(
  fn: () => Promise<unknown>,
  errorClass?: ErrorConstructor<E>,
  msgIncludes?: string,
  msg?: string,
): Promise<E> {
  try {
    await fn();
  } catch (error) {
    checkError(error, errorClass, msgIncludes, msg ?? "assertRejects");
    return error as E;
  }
  throw new AssertionError(msg ?? "Expected promise to reject, but it resolved");
}
