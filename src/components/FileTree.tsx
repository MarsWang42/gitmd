"use client";

import { ChevronRight, Folder, FolderOpen, FileText, File } from "lucide-react";
import type { TreeNode } from "@/lib/github";
import { cn } from "@/lib/utils";
import {
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
} from "@/components/ui/sidebar";

function TreeNodeItem({
  node,
  selectedPath,
  onSelect,
  depth,
  expandedPaths,
  onToggle,
}: {
  node: TreeNode;
  selectedPath: string | null;
  onSelect: (path: string) => void;
  depth: number;
  expandedPaths: Set<string>;
  onToggle: (path: string) => void;
}) {
  const isFolder = node.type === "tree";
  const isSelected = node.path === selectedPath;
  const isMarkdown = /\.(md|mdx|markdown)$/i.test(node.name);
  const expanded = expandedPaths.has(node.path);

  if (isFolder) {
    return (
      <SidebarMenuItem>
        <SidebarMenuButton
          onClick={() => onToggle(node.path)}
          className="gap-1.5"
        >
          <ChevronRight
            className={cn(
              "size-3.5 shrink-0 text-muted-foreground/60 transition-transform duration-200",
              expanded && "rotate-90"
            )}
          />
          {expanded ? (
            <FolderOpen className="size-4 shrink-0 text-muted-foreground" />
          ) : (
            <Folder className="size-4 shrink-0 text-muted-foreground" />
          )}
          <span className="truncate">{node.name}</span>
        </SidebarMenuButton>
        {expanded && (
          <SidebarMenuSub>
            {node.children.map((child) => (
              <TreeNodeItem
                key={child.path}
                node={child}
                selectedPath={selectedPath}
                onSelect={onSelect}
                depth={depth + 1}
                expandedPaths={expandedPaths}
                onToggle={onToggle}
              />
            ))}
          </SidebarMenuSub>
        )}
      </SidebarMenuItem>
    );
  }

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        onClick={() => isMarkdown && onSelect(node.path)}
        isActive={isSelected}
        className={cn("gap-1.5 pl-6", !isMarkdown && "opacity-40 cursor-default")}
        tooltip={isMarkdown ? node.path : "Not a markdown file"}
      >
        {isMarkdown ? (
          <FileText className="size-4 shrink-0 text-muted-foreground" />
        ) : (
          <File className="size-4 shrink-0 text-muted-foreground" />
        )}
        <span className="truncate">{node.name}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

export default function FileTree({
  tree,
  selectedPath,
  onSelect,
  expandedPaths,
  onToggle,
}: {
  tree: TreeNode[];
  selectedPath: string | null;
  onSelect: (path: string) => void;
  expandedPaths: Set<string>;
  onToggle: (path: string) => void;
}) {
  return (
    <>
      {tree.map((node) => (
        <TreeNodeItem
          key={node.path}
          node={node}
          selectedPath={selectedPath}
          onSelect={onSelect}
          depth={0}
          expandedPaths={expandedPaths}
          onToggle={onToggle}
        />
      ))}
    </>
  );
}
