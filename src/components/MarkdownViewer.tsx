"use client";

import { useCallback, useMemo } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import { remarkWikilinks } from "@/lib/remark-wikilinks";

const REHYPE_PLUGINS = [rehypeHighlight];

export default function MarkdownViewer({
  content,
  resolveWikilink,
  onNavigate,
}: {
  content: string;
  resolveWikilink: (target: string) => string | null;
  onNavigate: (path: string) => void;
}) {
  const remarkPlugins = useMemo(
    () => [remarkGfm, () => remarkWikilinks({ resolveLink: resolveWikilink })],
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
    <article
      onClick={handleClick}
      className="prose prose-neutral dark:prose-invert max-w-none prose-headings:font-semibold prose-headings:tracking-tight prose-a:text-primary prose-a:no-underline hover:prose-a:underline prose-code:before:content-none prose-code:after:content-none prose-code:bg-muted prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded-md prose-code:text-sm prose-pre:bg-muted prose-pre:border prose-pre:border-border prose-img:rounded-lg prose-blockquote:border-l-primary/30 prose-hr:border-border"
    >
      <ReactMarkdown remarkPlugins={remarkPlugins} rehypePlugins={REHYPE_PLUGINS}>
        {content}
      </ReactMarkdown>
    </article>
  );
}
