import Link from "next/link";
import { RiArrowRightLine, RiChat3Line, RiGitRepositoryLine, RiSearchLine } from "@remixicon/react";
import { BrandMark } from "@/components/layout/app-shell";
import { DevPilotIcon } from "@/components/icons/devpilot-icon";
import { GitHubIcon } from "@/components/icons/github-icon";
import { ModeToggle } from "@/components/ui/mode-toggle";
import { getGithubLoginUrl } from "@/lib/api";

const steps = [
  { title: "Connect GitHub", text: "Sign in with GitHub to get started with your repositories.", Icon: RiGitRepositoryLine },
  { title: "Index a repository", text: "DevPilot’s indexing step breaks code into searchable pieces so relevant files can be found.", Icon: RiSearchLine },
  { title: "Ask about your code", text: "Ask a question like “Where does login happen?” and follow the references back to the code.", Icon: RiChat3Line },
];

export default function Home() {
  return (
    <div className="min-h-svh bg-background bg-[radial-gradient(ellipse_at_top,rgba(249,115,22,0.12),transparent_60%)] text-foreground">
      <header className="mx-auto flex max-w-6xl items-center justify-between border-b border-border/60 px-5 py-4">
        <Link href="/" aria-label="DevPilot home"><BrandMark /></Link>
        <nav aria-label="Main navigation" className="flex items-center gap-4">
          <ModeToggle />
          <Link href="/login" className="text-sm font-medium hover:underline">Sign in</Link>
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-5 pb-16">
        <section className="mx-auto flex max-w-2xl flex-col items-center py-16 text-center sm:py-24">
          <DevPilotIcon className="mb-5 size-16" />
          <h1 className="font-heading text-5xl font-semibold tracking-tight sm:text-6xl">DevPilot</h1>
          <p className="mt-5 max-w-lg text-base leading-relaxed text-muted-foreground">
            Explore your GitHub repositories and find the code behind each answer.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3 text-sm font-semibold">
            <a href={getGithubLoginUrl()} className="inline-flex items-center gap-2 rounded-lg bg-orange-400 px-5 py-3 text-zinc-950 hover:bg-orange-300">
              <GitHubIcon className="size-5" /> Continue with GitHub <RiArrowRightLine aria-hidden="true" className="size-4" />
            </a>
            <a href="#how-it-works" className="rounded-lg border bg-card px-5 py-3 hover:bg-muted">How it works</a>
          </div>
        </section>
        <section id="how-it-works" aria-labelledby="workflow-heading" className="scroll-mt-6">
          <h2 id="workflow-heading" className="mb-4 font-heading text-xl font-semibold">How it works</h2>
          <ul className="grid gap-4 md:grid-cols-3">
            {steps.map(({ title, text, Icon }) => (
              <li key={title} className="rounded-xl border bg-card p-6 text-card-foreground">
                <Icon aria-hidden="true" className="mb-4 size-6 text-orange-700 dark:text-orange-400" />
                <h3 className="font-heading text-lg font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
