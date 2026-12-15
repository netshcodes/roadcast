import { Baby, CloudSun, StopCircle, Play } from "lucide-react";
import type { AuthUser } from "@/backend";
import { AuthForm } from "./auth-form";
import { BrandMark } from "./brand-mark";

const FEATURES = [
  {
    icon: CloudSun,
    title: "Weather along your route",
    body: "Scrub your departure time to see live ETAs and dodge rain windows before you leave.",
    iconClass: "bg-rest-marigold-container text-on-rest-marigold-container",
  },
  {
    icon: StopCircle,
    title: "Stops for your EV and whole crew",
    body: "Filter for EV charging, changing tables, family restrooms, and fenced pet areas.",
    iconClass: "bg-highway-green-container text-on-highway-green-container",
  },
  {
    icon: Baby,
    title: "Post-trip toll reminders",
    body: "Log the toll plazas you pass and get a clean checklist afterward so cashless tolls never slip through the cracks.",
    iconClass: "bg-signal-coral-container text-on-signal-coral-container",
  },
] as const;

interface WelcomeScreenProps {
  readonly onAuthenticated: (user: AuthUser) => void;
  readonly onTryDemo: () => void;
}

export function WelcomeScreen({
  onAuthenticated,
  onTryDemo,
}: WelcomeScreenProps) {
  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-atlas-canvas px-4 py-5 lg:p-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 select-none"
      >
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          className="block h-full w-full"
        >
          <defs>
            <pattern
              id="welcome-grid"
              width="80"
              height="80"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 80 0 L 0 0 0 80"
                fill="none"
                stroke="#CBD5E1"
                strokeWidth="0.6"
                strokeOpacity="0.45"
              />
            </pattern>
          </defs>
          <rect width="1440" height="900" fill="#F3F5F7" />
          <rect width="1440" height="900" fill="url(#welcome-grid)" />
          <g
            fill="none"
            stroke="#CBD5E1"
            strokeWidth="1.4"
            strokeDasharray="5 4"
            opacity="0.7"
          >
            <path d="M 120 140 L 460 165 L 440 520 L 90 500 Z" />
            <path d="M 460 165 L 920 135 L 940 490 L 440 520" />
            <path d="M 920 135 L 1340 180 L 1310 560 L 940 490" />
            <path d="M 220 510 L 680 520 L 710 820 L 200 810 Z" />
          </g>
          <path
            d="M -40 780 C 260 690, 480 620, 740 460 C 980 310, 1180 180, 1500 90"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="12"
            strokeLinecap="round"
            opacity="0.9"
          />
          <path
            d="M -40 780 C 260 690, 480 620, 740 460 C 980 310, 1180 180, 1500 90"
            fill="none"
            stroke="#E84A27"
            strokeWidth="5"
            strokeLinecap="round"
            opacity="0.35"
          />
        </svg>
      </div>

      <div className="relative z-10 grid w-full max-w-[980px] grid-cols-1 items-center gap-6 lg:grid-cols-[1fr_410px] lg:gap-10">
        <section
          aria-label="About RoadCast"
          className="flex flex-col gap-4 lg:gap-6"
        >
          <header className="flex items-center gap-3">
            <BrandMark className="size-9 lg:size-11" />
            <div>
              <h1 className="font-headline text-headline-md text-ink-primary lg:text-headline-lg">
                RoadCast
              </h1>
              <p className="font-label text-label-sm text-ink-secondary lg:text-body-sm">
                Stress-free road trip planning
              </p>
            </div>
          </header>

          <div className="flex flex-col gap-2 lg:gap-3">
            <h2 className="font-headline text-headline-lg text-balance text-ink-primary">
              Weather on your timeline
            </h2>
            <p className="max-w-prose text-body-sm text-pretty text-ink-secondary lg:text-body-md">
              Scrub your departure time to see live ETAs and dodge rain windows
              before you pull out.
            </p>
          </div>

          <div
            role="list"
            aria-label="Key RoadCast features"
            className="flex flex-col gap-2 lg:gap-3"
          >
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  role="listitem"
                  className="flex items-start gap-3 rounded-lg border-[1.5px] border-crisp-border bg-ticket-surface p-2.5 lg:gap-3.5 lg:p-3.5"
                >
                  <span
                    className={`inline-flex size-9 shrink-0 items-center justify-center rounded-lg lg:size-10 ${feature.iconClass}`}
                  >
                    <Icon className="size-4 lg:size-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-title text-title-sm text-ink-primary">
                      {feature.title}
                    </h3>
                    <p className="mt-0.5 text-label-sm text-pretty text-ink-secondary lg:text-body-sm">
                      {feature.body}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section
          aria-label="Sign in, create account, or try demo mode"
          className="flex flex-col gap-4 rounded-lg border-[1.5px] border-crisp-border bg-ticket-surface p-4 lg:p-6"
        >
          <div>
            <h2 className="font-headline text-headline-md text-ink-primary">
              Start planning
            </h2>
            <p className="mt-1 text-body-sm text-pretty text-ink-secondary">
              Sign in or create a free account to sync saved trips, or explore
              right away in demo mode.
            </p>
          </div>

          <AuthForm onAuthenticated={onAuthenticated} />

          <div className="relative flex items-center justify-center">
            <div className="w-full border-t-[1.5px] border-dashed border-crisp-border" />
            <span className="bg-ticket-surface px-2.5 font-label text-label-sm text-ink-secondary">
              or
            </span>
          </div>

          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={onTryDemo}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border-[1.5px] border-highway-green bg-highway-green-container px-4 py-2 font-label text-label-lg text-on-highway-green-container transition-colors duration-120 hover:bg-highway-green-container/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green focus-visible:ring-offset-2"
            >
              <Play className="size-4 text-highway-green" aria-hidden="true" />
              Try demo mode (no account)
            </button>
            <p className="text-center font-label text-label-sm text-pretty text-ink-secondary">
              No account created · Opens Charlotte → Chicago with live weather,
              tolls, and crew stops
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
