/** Shared mutable scroll progress for the hero (0 → 1). Read inside rAF / useFrame — no React re-renders. */
export interface ProgressRef {
  value: number;
}
export const createProgress = (): ProgressRef => ({ value: 0 });
