import type { Metadata } from "next";
import { BuildTabs } from "@/components/build/BuildTabs";
import { SkoolButton } from "@/components/build/SkoolButton";
import { Frame } from "@/components/ui/page-frame";
import { TESTIMONIALS } from "@/lib/build-community";

export const metadata: Metadata = {
  title: "Build",
  description: "Fynda Build is a Skool community for going from idea to a shipped first app with AI tools.",
};

const BENEFITS = [
  { title: "A scoped idea", text: "Cut your idea down to one flow worth building, using real apps as your map." },
  { title: "An app on your phone", text: "Build it feature by feature with AI coding tools, even if you are new to code." },
  { title: "Accounts and payments", text: "Add saved data, sign-in and a paid plan when your idea needs them." },
  { title: "A launch", text: "Prepare your listing, test with TestFlight and submit to the App Store." },
  { title: "A community", text: "Share work, ask when you are stuck and learn from others on Skool." },
  { title: "Build analysis", text: "See how hard apps are to build and which tools they need, across Fynda." },
];

const SPRINTS = [
  { title: "Pick and scope", output: "A one-page plan" },
  { title: "Design the flow", output: "Clickable screens" },
  { title: "Build with AI", output: "An app on your phone" },
  { title: "Data and payments", output: "A usable beta" },
  { title: "Launch", output: "A submitted app" },
];

const FAQ = [
  { q: "Do I need to know how to code?", a: "No. The sprints are written for people using AI coding tools. Developers can move faster and take on harder ideas." },
  { q: "Where does the cohort happen?", a: "In a Skool community. Joining, access and any payment happen on Skool." },
  { q: "When does it start and what does it cost?", a: "Current dates and pricing are listed on the Skool community page." },
  { q: "What do I need?", a: "A computer, ideally a Mac and an iPhone, plus an AI coding tool. Publishing needs the Apple Developer Program, about US$99 a year. Tools are paid separately." },
  { q: "Who owns what I build?", a: "You build your own app under your own developer account." },
  { q: "Is success guaranteed?", a: "No. The aim is to help you ship something real. Whether people pay for it depends on the problem and your work." },
];

export default function BuildPage() {
  return (
    <Frame title="Build" description="Ship your first app in five sprints. A community cohort on Skool that takes you from idea to App Store with AI tools.">
      <div className="mb-5">
        <SkoolButton />
      </div>
      <BuildTabs benefits={BENEFITS} sprints={SPRINTS} faq={FAQ} testimonials={TESTIMONIALS} />
    </Frame>
  );
}
