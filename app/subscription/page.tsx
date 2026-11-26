import { Suspense } from "react";
import type { Metadata } from "next";
import { SubscriptionScreen } from "@/components/subscription-screen";

export const metadata: Metadata = {
  title: "Subscription",
};

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="animate-pulse px-4 pt-6" aria-hidden>
          <div className="h-8 w-40 rounded-full bg-muted" />
          <div className="mt-4 h-24 rounded-3xl bg-muted" />
        </div>
      }
    >
      <SubscriptionScreen />
    </Suspense>
  );
}
