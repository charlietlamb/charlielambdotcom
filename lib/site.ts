export const SITE = {
  name: "Charlie Lamb",
  host: "charlielamb.com",
  location: "London",
  role: "Founding engineer at Autumn",
  email: "charlielamb20@icloud.com",
  github: "charlietlamb",
  intro:
    "London based software engineer, working as a founding engineer at Autumn. I like writing strict, clean TypeScript with tools like Effect, Bun, and Zod - the stronger the types, the better.",
} as const;

export const STACK = [
  { name: "TypeScript", url: "https://www.typescriptlang.org" },
  { name: "Effect", url: "https://effect.website" },
  { name: "Bun", url: "https://bun.sh" },
  { name: "Zod", url: "https://zod.dev" },
] as const;

export const SITE_PROJECTS = [
  {
    slug: "avazal",
    name: "Avazal",
    description: "The agentic workspace for engineering teams",
    website: "https://avazal.com",
    repo: null,
  },
  {
    slug: "sphynx",
    name: "Sphynx",
    description:
      "Run coding agent evals across harnesses, models, and sandboxes",
    website: "https://sphynx.sh",
    repo: "sphynx",
  },
  {
    slug: "anpord",
    name: "Anpord",
    description: "Agentic code review",
    website: "https://github.com/charlietlamb/anpord",
    repo: "anpord",
  },
  {
    slug: "openlogs",
    name: "OpenLogs",
    description: "Give coding agents access to your logs",
    website: "https://openlogs.dev",
    repo: "openlogs",
  },
  {
    slug: "ferix",
    name: "Ferix",
    description: "Discover and share agent skills",
    website: "https://www.ferix.ai",
    repo: "ferix",
  },
] as const;

export const POSTS = [
  {
    slug: "redesigning-autumn-in-3-days",
    title: "Redesigning Autumn in 3 days",
    publication: "Autumn",
    href: "https://useautumn.com/blog/redesigning-autumn-in-3-days",
    publishedAt: "2026-11-24",
  },
] as const;

export const SOCIALS = [
  {
    slug: "github",
    label: "GitHub",
    href: "https://go.charlielamb.com/github",
  },
  { slug: "x", label: "X", href: "https://go.charlielamb.com/x" },
  {
    slug: "linkedin",
    label: "LinkedIn",
    href: "https://go.charlielamb.com/linkedin",
  },
] as const;
