"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { signOutFirebase } from "@/lib/firebase";
import { clearVaultDek } from "@/lib/vault";

export function SignOutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const onClick = async () => {
    setBusy(true);
    try {
      await fetch("/api/auth/session", { method: "DELETE" });
    } catch {
      /* cookie may already be gone */
    }
    await signOutFirebase().catch(() => undefined);
    clearVaultDek();
    router.push("/login");
    router.refresh();
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className="press inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink disabled:opacity-50"
    >
      {busy && <Loader2 size={14} className="animate-spin" />}
      Sign out
    </button>
  );
}
