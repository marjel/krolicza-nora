export const isDefined = <T>(value: T | null | undefined): value is T =>
  value !== null && value !== undefined;

export const clamp = (value: number, minimum: number, maximum: number): number =>
  Math.min(Math.max(value, minimum), maximum);
