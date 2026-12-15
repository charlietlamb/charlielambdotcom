import { PaperPlaneTiltIcon } from "@phosphor-icons/react/ssr";
import { Contributions } from "@/components/contributions";
import { Header } from "@/components/header";
import { PageTurn } from "@/components/page-turn";
import { Projects } from "@/components/projects";
import { ShellSwitch } from "@/components/shell/shell-switch";
import { Socials } from "@/components/socials";
import { UltramarinePage } from "@/components/ultramarine-page";
import { Writing } from "@/components/writing";
import { SHELL_BOOT_SCRIPT } from "@/lib/shell/mode";

export default function Home() {
  return (
    <ShellSwitch>
      <script>{SHELL_BOOT_SCRIPT}</script>
      <div className="portfolio-view mx-auto flex min-h-dvh w-full max-w-2xl flex-col gap-(--section-gap) px-6 py-8 [--section-gap:clamp(1.75rem,4dvh,2.5rem)] sm:justify-center">
        <Header />
        <Projects />
        <Writing />
        <Contributions />
        <footer className="flex flex-col gap-3 pt-4 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <span>
            If you want to get in touch, feel free to send me an{" "}
            <a
              href="mailto:charlielamb20@icloud.com"
              aria-label="Email Charlie"
              className="group inline-flex items-center gap-1 text-muted-foreground transition-colors hover:text-foreground"
            >
              <span className="grid size-4 place-items-center rounded-[3px] bg-muted-foreground text-background transition-colors group-hover:bg-foreground">
                <PaperPlaneTiltIcon weight="fill" className="size-2.5" />
              </span>
              <span className="font-medium tracking-tight">email</span>
            </a>
            .
          </span>
          <Socials />
        </footer>
      </div>
      <div className="ultramarine-view">
        <UltramarinePage />
      </div>
      <PageTurn />
    </ShellSwitch>
  );
}
