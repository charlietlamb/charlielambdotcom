import { AutumnIcon } from "@/components/icons/autumn-icon";
import { ShellTrigger } from "@/components/shell/shell-trigger";
import { ThemeToggle } from "@/components/theme-toggle";
import { ToolLink } from "@/components/tool-link";

export function Header() {
  return (
    <header className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="font-medium text-foreground">Charlie Lamb</h1>
        <div className="flex items-center gap-4">
          <ShellTrigger />
          <ThemeToggle />
        </div>
      </div>
      <p className="text-pretty leading-snug text-muted-foreground">
        London based software engineer, working as a founding engineer at{" "}
        <ToolLink
          backgroundTint="autumn"
          href="https://useautumn.com"
          label="Autumn"
          icon={AutumnIcon}
          suffix="."
        />{" "}
        I like thinking about complex problems that can be solved at scale with
        agents.
      </p>
    </header>
  );
}
