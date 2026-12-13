/**
 * Minimal class-name joiner for UI components (shadcn-style `cn`
 * without extra dependencies, since components only need conditional
 * string composition, not tailwind-merge conflict resolution).
 */
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}
