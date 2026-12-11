/** Returns a shallow copy of obj with the given keys removed — used to strip internal ids/FKs from API responses. */
export function omitKeys<T extends object, K extends keyof T>(obj: T, keys: K[]): Omit<T, K> {
  const keysToOmit = new Set<string>(keys as string[]);
  return Object.fromEntries(
    Object.entries(obj).filter(([key]) => !keysToOmit.has(key)),
  ) as Omit<T, K>;
}
