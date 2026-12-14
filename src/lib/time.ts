/**
 * Format an ISO timestamp as relative time within 30 days, or a concise
 * calendar date beyond that (e.g. "5 minutes ago", "on Dec 4").
 */
export function timeAgo(iso: string): string {
  const date = new Date(iso);
  const ts = date.getTime();
  if (Number.isNaN(ts)) return iso;

  const diffSec = Math.floor((Date.now() - ts) / 1000);
  if (diffSec < 45) return "just now";

  const mins = Math.floor(diffSec / 60);
  if (mins < 60) {
    return `${mins} ${mins === 1 ? "minute" : "minutes"} ago`;
  }

  const hours = Math.floor(mins / 60);
  if (hours < 24) {
    return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
  }

  const days = Math.floor(hours / 24);
  if (days <= 30) {
    return `${days} ${days === 1 ? "day" : "days"} ago`;
  }

  const sameYear = date.getFullYear() === new Date().getFullYear();
  const formatted = date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  });
  return `on ${formatted}`;
}
