"use client";

import { useCallback, useMemo } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkFrontmatter from "remark-frontmatter";
import rehypeHighlight from "rehype-highlight";
import matter from "gray-matter";
import { remarkWikilinks } from "@/lib/remark-wikilinks";

const REHYPE_PLUGINS = [rehypeHighlight];

function formatValue(value: unknown): string {
  if (Array.isArray(value)) return value.map(formatValue).join(", ");
  if (value instanceof Date) return value.toISOString().split("T")[0];
  if (typeof value === "object" && value !== null) return JSON.stringify(value);
  return String(value);
}

function Frontmatter({ data }: { data: Record<string, unknown> }) {
  const entries = Object.entries(data);
  if (entries.length === 0) return null;

  return (
    <div className="mb-6 rounded-lg border border-border text-sm">
      {entries.map(([key, value], i) => (
        <div
          key={key}
          className={`flex gap-2 px-3 py-1.5 ${i !== entries.length - 1 ? "border-b border-border" : ""}`}
        >
          <span className="shrink-0 text-muted-foreground min-w-[80px]">
            {key}
          </span>
          <span className="text-foreground break-all">
            {formatValue(value)}
          </span>
        </div>
      ))}
    </div>
  );
}

export default function MarkdownViewer({
  content,
  resolveWikilink,
  onNavigate,
}: {
  content: string;
  resolveWikilink: (target: string) => string | null;
  onNavigate: (path: string) => void;
}) {
  const { frontmatter, body } = useMemo(() => {
    try {
      const { data, content: body } = matter(content);
      return { frontmatter: Object.keys(data).length > 0 ? data : null, body };
    } catch {
      return { frontmatter: null, body: content };
    }
  }, [content]);

  const remarkPlugins = useMemo(
    () => [remarkGfm, remarkFrontmatter, () => remarkWikilinks({ resolveLink: resolveWikilink })],
    [resolveWikilink]
  );

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLElement>) => {
      const anchor = (e.target as HTMLElement).closest("a");
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (href?.startsWith("wikilink:")) {
        e.preventDefault();
        onNavigate(href.slice("wikilink:".length).split("#")[0]);
      }
    },
    [onNavigate]
  );

  return (
    <div>
      {frontmatter && <Frontmatter data={frontmatter} />}
      <article
        onClick={handleClick}
        className="prose prose-neutral dark:prose-invert max-w-none prose-headings:font-semibold prose-headings:tracking-tight prose-a:text-primary prose-a:no-underline hover:prose-a:underline prose-code:before:content-none prose-code:after:content-none prose-code:bg-muted prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded-md prose-code:text-sm prose-pre:bg-muted prose-pre:border prose-pre:border-border prose-img:rounded-lg prose-blockquote:border-l-primary/30 prose-hr:border-border"
      >
        <ReactMarkdown remarkPlugins={remarkPlugins} rehypePlugins={REHYPE_PLUGINS}>
          {body}
        </ReactMarkdown>
      </article>
    </div>
  );
}
