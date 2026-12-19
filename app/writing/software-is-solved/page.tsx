import type { Metadata } from "next";
import { Article, ArticleHeading, ArticleLink } from "@/components/article";
import { POSTS } from "@/lib/site";

const post = POSTS.find((entry) => entry.slug === "software-is-solved");

if (!post) throw new Error("Missing software-is-solved post");

const description =
  "If something can be built in a weekend it isn't valuable. Three routes for engineers once software is solved.";

export const metadata: Metadata = {
  title: post.title,
  description,
  alternates: { canonical: post.href },
  openGraph: {
    type: "article",
    title: post.title,
    description,
    url: post.href,
    publishedTime: post.publishedAt,
  },
  twitter: {
    card: "summary_large_image",
    title: post.title,
    description,
  },
};

export default function SoftwareIsSolved() {
  if (!post) return null;

  return (
    <Article title={post.title} publishedAt={post.publishedAt}>
      <p>
        Since the release of{" "}
        <ArticleLink href="https://www.anthropic.com/claude/opus">
          Opus 5.5
        </ArticleLink>{" "}
        I haven’t opened an IDE. My work now consists of prompting five agents
        in parallel, each running in a sandbox in some datacenter. I think about
        problems at a high level and QA the results. Architecture still needs
        thought, but otherwise an agent with the right context can do anything.
        Software that previously took months to write now takes days.
      </p>
      <p>
        I didn’t read a single line of code while creating my previous project,{" "}
        <ArticleLink href="https://avazal.com">Avazal</ArticleLink>. I built a
        strong base and thought deeply about the context given to the agent;
        after that I was just prompting away. At first I wasn’t going to{" "}
        <ArticleLink href="https://github.com/charlietlamb/avazal">
          open source it
        </ArticleLink>
        , but if someone actually wanted to copy it they could just hill-climb
        with Opus 5.5 and have something similar in a day.
      </p>
      <p>
        If something can be created in a weekend it isn’t valuable, which means
        the type of problems we try to solve as engineers has to change. There
        are three routes which interest me here.
      </p>

      <ArticleHeading>1. Building something agents want</ArticleHeading>
      <p>
        <ArticleLink href="https://planetscale.com">PlanetScale</ArticleLink>,{" "}
        <ArticleLink href="https://useautumn.com">Autumn</ArticleLink> and{" "}
        <ArticleLink href="https://www.context.dev">Context.dev</ArticleLink>{" "}
        are all building something agents want. PlanetScale is best-in-class
        Postgres, and no one wants to take risks with their database. Autumn is
        battle-tested billing infrastructure: you don’t want anyone getting
        overcharged, taking what they don’t have, or the headache of managing
        customers across many vendors. Context.dev provides information that
        isn’t in an agent’s training data, which is vital for it to perform well
        in the majority of cases.
      </p>
      <p>
        In theory you could get an agent to write software that does any one of
        these things, but the smartest companies will keep using trusted
        providers.
      </p>

      <ArticleHeading>2. Applying agents to vertical domains</ArticleHeading>
      <p>
        <ArticleLink href="https://legora.com">Legora</ArticleLink>,{" "}
        <ArticleLink href="https://www.happyrobot.ai">HappyRobot</ArticleLink>{" "}
        and <ArticleLink href="https://www.conduct.ai">Conduct</ArticleLink> do
        this today. I’m sure there’s still 100x more adoption waiting for agents
        in most industries; friends working in finance don’t know what model
        they’re using and just tell me Copilot is great. If we approach these
        industries the same way we approach software engineering today, with
        hundreds of agents running in the cloud, I think they will be completely
        revolutionised.
      </p>

      <ArticleHeading>3. The infrastructure that powers agents</ArticleHeading>
      <p>
        The cost of getting started here is much higher than starting a software
        company. Whether you’re looking at training or inference, you need
        access to GPUs, which can cost hundreds of thousands of dollars. There
        are so many problems to solve: how do you make GPUs more widely
        accessible, how do you bring the costs down, how do you help startups
        finance them? This gets especially interesting as the gap between open
        and closed models shrinks.
      </p>

      <p className="pt-2">
        It’s an exciting time for software engineers who can think about solving
        complex problems outside of a git repository.
      </p>
    </Article>
  );
}
