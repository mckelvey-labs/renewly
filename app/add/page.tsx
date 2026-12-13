import type { Metadata } from "next";
import { AddScreen } from "@/components/add-screen";

export const metadata: Metadata = {
  title: "Add a subscription",
};

export default function Page() {
  return <AddScreen />;
}
