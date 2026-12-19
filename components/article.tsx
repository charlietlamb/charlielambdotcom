import { ArrowLeftIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";

const DATE_FORMAT = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export function Article({
  title,
  publishedAt,
  children,
}: {
  title: string;
  publishedAt: string;
  children: React.ReactNode;
}) {
  return (
    <main className="mx-auto w-full max-w-2xl px-6 py-16 sm:py-24">
      <Link
        href="/"
        className="group inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeftIcon
          weight="bold"
          className="size-3 transition-transform group-hover:-translate-x-0.5"
        />
        Charlie Lamb
      </Link>
      <article className="mt-12">
        <header className="space-y-2">
          <h1 className="text-balance text-2xl font-medium tracking-tight text-foreground">
            {title}
          </h1>
          <time
            dateTime={publishedAt}
            className="block text-sm tabular-nums text-muted-foreground"
          >
            {DATE_FORMAT.format(new Date(publishedAt))}
          </time>
        </header>
        <div className="mt-10 space-y-5 text-[15px] leading-7 text-pretty text-foreground/85">
          {children}
        </div>
      </article>
    </main>
  );
}

export function ArticleHeading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="pt-5 text-base font-medium tracking-tight text-foreground">
      {children}
    </h2>
  );
}

export function ArticleLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="font-medium text-foreground underline decoration-foreground/25 decoration-1 underline-offset-[3px] transition-colors hover:decoration-foreground"
    >
      {children}
    </a>
  );
}
