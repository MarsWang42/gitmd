import { visit } from "unist-util-visit";
import type { Root, Text, Link } from "mdast";

const WIKILINK_RE = /\[\[([^\]]+?)\]\]/g;

/**
 * Remark plugin that transforms [[wikilinks]] into markdown links.
 * Supports: [[Page]], [[Page|Display]], [[Page#Heading]], [[Page#Heading|Display]]
 */
export function remarkWikilinks({
  resolveLink,
}: {
  resolveLink: (target: string) => string | null;
}) {
  return (tree: Root) => {
    visit(tree, "text", (node: Text, index, parent) => {
      if (!parent || index === undefined) return;

      const { value } = node;
      const children: (Text | Link)[] = [];
      let lastIndex = 0;
      let match: RegExpExecArray | null;

      WIKILINK_RE.lastIndex = 0;
      while ((match = WIKILINK_RE.exec(value)) !== null) {
        if (match.index > lastIndex) {
          children.push({ type: "text", value: value.slice(lastIndex, match.index) });
        }

        const inner = match[1];
        const pipeIndex = inner.indexOf("|");
        const target = (pipeIndex >= 0 ? inner.slice(0, pipeIndex) : inner).trim();
        const display = (pipeIndex >= 0 ? inner.slice(pipeIndex + 1) : inner).trim();
        const resolved = resolveLink(target);

        if (resolved) {
          const hashIndex = target.indexOf("#");
          const fragment = hashIndex >= 0 ? "#" + target.slice(hashIndex + 1) : "";
          children.push({
            type: "link",
            url: `wikilink:${resolved}${fragment}`,
            children: [{ type: "text", value: display }],
          } as Link);
        } else {
          children.push({ type: "text", value: display });
        }

        lastIndex = match.index + match[0].length;
      }

      if (children.length === 0) return;

      if (lastIndex < value.length) {
        children.push({ type: "text", value: value.slice(lastIndex) });
      }

      parent.children.splice(index, 1, ...children);
    });
  };
}
