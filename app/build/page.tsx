import type { Metadata } from "next";
import { BuildOverview } from "@/components/build/BuildOverview";
import { Frame } from "@/components/ui/page-frame";

export const metadata: Metadata = {
  title: "Build",
  description: "Fynda Build is a Skool community for going from idea to a shipped first app with AI tools.",
};

export default function BuildPage() {
  return (
    <Frame title="Build" description="Ship your first app in five sprints. A community cohort on Skool that takes you from idea to App Store with AI tools.">
      <BuildOverview />
    </Frame>
  );
}
