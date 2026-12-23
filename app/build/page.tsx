import type { Metadata } from "next";
import { BuildOverview } from "@/components/build/BuildOverview";

export const metadata: Metadata = {
  title: "Build",
  description: "Fynda Build is a Skool community for going from idea to a shipped first app with AI tools.",
};

export default function BuildPage() {
  return (
      <BuildOverview />
  );
}
