"use client";

import { useRef } from "react";
import { BookOpen, Loader2, Search, Github, LogOut } from "lucide-react";
import { useRepo } from "@/hooks/use-repo";
import { useAuth } from "@/hooks/use-auth";
import { useScrollDirection } from "@/hooks/use-scroll-direction";
import FileTree from "@/components/FileTree";
import MarkdownViewer from "@/components/MarkdownViewer";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarMenu,
  SidebarInset,
  SidebarTrigger,
} from "@/components/ui/sidebar";

export default function Home() {
  const { user, githubToken, loading: authLoading, signIn, signOut } = useAuth();
  const {
    repoInput, setRepoInput, repo, tree, selectedPath, content,
    loading, fileLoading, error, expandedPaths,
    resolveWikilinkFn, loadRepo, loadFile, toggleFolder,
  } = useRepo(githubToken, authLoading);

  const scrollRef = useRef<HTMLDivElement>(null);
  const headerVisible = useScrollDirection(scrollRef);

  return (
    <SidebarProvider>
      <Sidebar variant="sidebar" collapsible="offcanvas">
        <SidebarHeader className="p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadRepo(repoInput);
            }}
            className="flex gap-2"
          >
            <Input
              value={repoInput}
              onChange={(e) => setRepoInput(e.target.value)}
              placeholder="owner/repo"
              className="h-9 text-sm"
              spellCheck={false}
              autoComplete="off"
            />
            <Button type="submit" size="sm" disabled={loading} className="shrink-0">
              {loading ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}
            </Button>
          </form>
          {repo && (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1">
              <Github className="size-3" />
              <span className="truncate">{repo.owner}/{repo.name}</span>
            </div>
          )}
        </SidebarHeader>
        <Separator />
        <SidebarContent>
          <ScrollArea className="h-full">
            <SidebarMenu className="p-2">
              {tree.length > 0 ? (
                <FileTree
                  tree={tree}
                  selectedPath={selectedPath}
                  onSelect={loadFile}
                  expandedPaths={expandedPaths}
                  onToggle={toggleFolder}
                />
              ) : !loading && (
                <div className="px-3 py-8 text-center text-sm text-muted-foreground">
                  {repo ? "No files found" : "Load a repository to browse"}
                </div>
              )}
              {loading && (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="size-5 animate-spin text-muted-foreground" />
                </div>
              )}
            </SidebarMenu>
          </ScrollArea>
        </SidebarContent>
      </Sidebar>

      <SidebarInset className="relative">
        <header
          className={`sticky top-0 z-10 flex h-12 items-center gap-3 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 px-4 transition-transform duration-300 ${
            headerVisible ? "translate-y-0" : "-translate-y-full"
          }`}
        >
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="h-5" />
          <div className="flex items-center gap-2">
            <BookOpen className="size-4 text-muted-foreground" />
            <span className="text-sm font-medium tracking-tight">GitMD</span>
          </div>
          {selectedPath && (
            <>
              <Separator orientation="vertical" className="h-5" />
              <span className="text-xs text-muted-foreground font-mono truncate">
                {selectedPath}
              </span>
            </>
          )}
          <div className="ml-auto flex items-center gap-2">
            {user ? (
              <div className="flex items-center gap-2">
                {user.user_metadata?.avatar_url && (
                  <img
                    src={user.user_metadata.avatar_url}
                    alt={user.user_metadata.user_name ?? "avatar"}
                    className="size-6 rounded-full"
                  />
                )}
                <Button variant="ghost" size="icon" onClick={signOut} className="size-8">
                  <LogOut className="size-4" />
                </Button>
              </div>
            ) : (
              <Button variant="ghost" size="sm" onClick={signIn} className="gap-1.5 text-xs">
                <Github className="size-3.5" />
                Sign in
              </Button>
            )}
            <ThemeToggle />
          </div>
        </header>

        <div ref={scrollRef} className="flex-1 overflow-y-auto">
          <div className="max-w-3xl mx-auto px-4 sm:px-8 py-6 sm:py-10">
            {error && (
              <div className="mb-6 p-3 text-sm bg-destructive/10 text-destructive rounded-lg border border-destructive/20">
                {error}
              </div>
            )}

            {fileLoading && (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="size-6 animate-spin text-muted-foreground" />
              </div>
            )}

            {!fileLoading && content !== null && (
              <MarkdownViewer
                content={content}
                resolveWikilink={resolveWikilinkFn}
                onNavigate={loadFile}
              />
            )}

            {!fileLoading && content === null && !error && !loading && (
              <EmptyState repo={repo} onLoadExample={(example) => {
                setRepoInput(example);
                loadRepo(example);
              }} />
            )}
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}

const EXAMPLE_REPOS = ["obsidianmd/obsidian-help", "vercel/next.js"];

function EmptyState({
  repo,
  onLoadExample,
}: {
  repo: { owner: string; name: string } | null;
  onLoadExample: (repo: string) => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center gap-4">
      <div className="size-16 rounded-2xl bg-muted flex items-center justify-center">
        <BookOpen className="size-8 text-muted-foreground" />
      </div>
      <div className="space-y-1.5">
        <h2 className="text-lg font-medium">
          {repo ? "Select a file" : "Read markdown from GitHub"}
        </h2>
        <p className="text-sm text-muted-foreground max-w-sm">
          {repo
            ? "Choose a markdown file from the sidebar to start reading."
            : "Enter a public GitHub repository in the sidebar to browse its markdown files."}
        </p>
      </div>
      {!repo && (
        <div className="flex flex-wrap gap-2 justify-center mt-2">
          {EXAMPLE_REPOS.map((example) => (
            <Button
              key={example}
              variant="outline"
              size="sm"
              className="font-mono text-xs"
              onClick={() => onLoadExample(example)}
            >
              {example}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
