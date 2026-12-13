import type { Metadata } from "next";
import { Dashboard } from "@/components/dashboard";

export const metadata: Metadata = {
  title: "Renewly",
  description: "Never get charged for something you forgot again.",
};

export default function Page() {
  return <Dashboard />;
}
