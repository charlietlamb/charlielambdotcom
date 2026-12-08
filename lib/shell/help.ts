export const HELP = [
  { name: "about", usage: "about", description: "who is charlie?" },
  { name: "projects", usage: "projects", description: "things i'm building" },
  { name: "repos", usage: "repos [-a]", description: "public github repos" },
  { name: "writing", usage: "writing", description: "posts and articles" },
  {
    name: "contributions",
    usage: "contributions",
    description: "commits this year",
  },
  { name: "stack", usage: "stack", description: "tools i like" },
  { name: "contact", usage: "contact", description: "get in touch" },
  {
    name: "open",
    usage: "open <name>",
    description: "open a project, repo, post or social",
  },
  {
    name: "gh",
    usage: "gh repo view <name>",
    description: "repo details and readme",
  },
  { name: "neofetch", usage: "neofetch", description: "system info" },
  {
    name: "theme",
    usage: "theme [light|dark]",
    description: "switch theme, or toggle with no args",
  },
  { name: "clear", usage: "clear", description: "clear the screen" },
  { name: "exit", usage: "exit", description: "back to the site" },
] as const;

export const HELP_FOOTER =
  "ls, cd, cat, grep, tree, jq, head, wc and pipes all work too. try: cat projects/sphynx.md";
