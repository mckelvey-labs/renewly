import type { Metadata } from "next";
import { SavedScreen } from "@/components/saved-screen";

export const metadata: Metadata = {
  title: "Money saved",
};

export default function Page() {
  return <SavedScreen />;
}
