/**
 * Minimal class-name joiner for ui components (shadcn-style `cn`
 * without extra dependencies — our components only need conditional
 * string composition, not tailwind-merge conflict resolution).
 */
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}
