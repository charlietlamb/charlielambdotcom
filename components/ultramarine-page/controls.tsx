import { ShellTrigger } from "@/components/shell/shell-trigger";
import { ThemeToggle } from "@/components/theme-toggle";

export function UltramarineControls() {
  return (
    <div className="flex items-center gap-4">
      <ShellTrigger />
      <ThemeToggle />
    </div>
  );
}
