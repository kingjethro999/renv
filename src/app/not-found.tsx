import Link from "next/link";
import { Logo } from "@/components/Logo";
import { CipherParticleField } from "@/components/fx/CipherParticleField";
import { DecryptedText } from "@/components/fx/DecryptedText";

export default function NotFound() {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-night px-4 py-20 text-night-ink">
      <CipherParticleField theme="dark" density={34} className="opacity-55" />

      <div className="relative z-10 w-full max-w-md rounded-2xl border border-night-line bg-night-surface/90 p-8 text-center backdrop-blur-md">
        <div className="mb-6 flex justify-center">
          <Link href="/" aria-label="Renv home" className="rounded-lg bg-white px-2.5 py-1.5">
            <Logo size={26} />
          </Link>
        </div>

        <p className="font-mono text-xs tracking-wider text-mint uppercase">
          404 / Not found
        </p>
        <h1 className="title mt-3 text-3xl font-semibold text-night-ink">
          <DecryptedText text="Route does not exist." trigger="mount" durationMs={180} />
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-night-ink-2">
          The repository, page, or path you asked for is missing or you lack a
          key grant for it.
        </p>

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="press inline-flex items-center rounded-lg bg-white px-4 py-2.5 text-sm font-medium text-ink transition-opacity hover:opacity-90"
          >
            Back to home
          </Link>
          <Link
            href="/app"
            className="press inline-flex items-center rounded-lg border border-night-line bg-night px-4 py-2.5 text-sm font-medium text-night-ink transition-colors hover:border-night-ink-2"
          >
            Open workspace
          </Link>
        </div>
      </div>
    </main>
  );
}
