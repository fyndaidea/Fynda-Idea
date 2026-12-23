import { Check, Plus } from "lucide-react";
import type { ReactNode } from "react";
import { SkoolButton } from "@/components/build/SkoolButton";
import { TESTIMONIALS } from "@/lib/build-community";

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

const POINTS = ["Five sprints, idea to launch", "Built with AI coding tools", "You own what you build", "A computer and an AI tool to start"];

const CARD = "rounded-2xl border border-[color:var(--card-border)] bg-[color:var(--card)]";
const MUTED = "text-[color:var(--muted-foreground,var(--muted))]";
const Heading = ({ children }: { children: string }) => <h2 className="mb-3 text-[18px] font-bold tracking-tight">{children}</h2>;

/** The offer stays in view on the left while the detail scrolls on the right. */
export function BuildOverview({ inspiration }: { inspiration?: ReactNode }) {
  return (
    // Carries its own margins and title, so the page matches in every Fynda app.
    <div className="mx-auto w-full max-w-7xl px-4 pb-10 pt-4 sm:px-5 lg:px-6 lg:pt-5">
    <header className="mb-5 border-b border-[color:var(--card-border)] pb-6">
      <h1 className="text-2xl font-bold tracking-tight text-[color:var(--foreground)] md:text-[1.75rem]">Build</h1>
      <p className={`mt-1.5 max-w-2xl text-[15px] leading-relaxed ${MUTED}`}>
        Ship your first app in five sprints. A community cohort on Skool that takes you from idea to App Store with AI tools.
      </p>
    </header>
    <div className="grid items-start gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
      <aside className={`${CARD} p-5 lg:sticky lg:top-20`}>
        <h2 className="text-[22px] font-bold leading-tight tracking-tight">Ship your first app</h2>
        <ul className="my-4 space-y-2">
          {POINTS.map((point) => (
            <li key={point} className="flex items-start gap-2 text-[13px]">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-[color:var(--accent)]" strokeWidth={2.5} aria-hidden />
              {point}
            </li>
          ))}
        </ul>
        <SkoolButton />
        {inspiration}
      </aside>

      <div className="space-y-8">
        <section>
          <Heading>Sprints</Heading>
          <ol className={`${CARD} divide-y divide-[color:var(--card-border)]`}>
            {SPRINTS.map((sprint, i) => (
              <li key={sprint.title} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-4">
                <span className={`w-16 text-[11px] font-bold uppercase tracking-wider ${MUTED}`}>Sprint {i + 1}</span>
                <h3 className="min-w-0 flex-1 text-[15px] font-semibold">{sprint.title}</h3>
                <span className="rounded-full bg-[color:var(--accent-muted)] px-3 py-1 text-[12px] font-semibold text-[color:var(--accent)]">{sprint.output}</span>
              </li>
            ))}
          </ol>
        </section>

        <section>
          <Heading>What you get</Heading>
          <ul className="grid gap-3 sm:grid-cols-2">
            {BENEFITS.map((benefit) => (
              <li key={benefit.title} className={`${CARD} p-4`}>
                <h3 className="text-[14px] font-semibold">{benefit.title}</h3>
                <p className={`mt-1 text-[13px] leading-5 ${MUTED}`}>{benefit.text}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* Real members' words only, so the section waits until there are some. */}
        {TESTIMONIALS.length ? (
          <section>
            <Heading>Testimonials</Heading>
            <ul className="grid gap-3 sm:grid-cols-2">
              {TESTIMONIALS.map((t) => (
                <li key={`${t.name}-${t.quote}`} className={`${CARD} p-4`}>
                  <figure>
                    <blockquote className="text-[14px] leading-6">“{t.quote}”</blockquote>
                    <figcaption className="mt-3 text-[12.5px]">
                      <span className="font-semibold">{t.name}</span>
                      {t.detail ? <span className={MUTED}> · {t.detail}</span> : null}
                    </figcaption>
                  </figure>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section>
          <Heading>Questions</Heading>
          <div className="space-y-2">
            {FAQ.map((item) => (
              <details key={item.q} name="build-faq" className={`group ${CARD}`}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-[14px] font-semibold [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <Plus className={`h-4 w-4 shrink-0 transition group-open:rotate-45 ${MUTED}`} aria-hidden />
                </summary>
                <p className={`px-4 pb-3.5 text-[13px] leading-6 ${MUTED}`}>{item.a}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </div>
    </div>
  );
}
