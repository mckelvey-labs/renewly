"use client";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="px-4 pt-10">
      <h1 className="text-2xl font-extrabold tracking-tight">Renewly hit a snag</h1>
      <p className="mt-2 text-base leading-relaxed text-muted-foreground">
        Your subscriptions are still saved on this device.
      </p>
      <button type="button" className="btn-brand mt-6 h-12 rounded-2xl px-5 text-base" onClick={reset}>
        Try again
      </button>
    </div>
  );
}
