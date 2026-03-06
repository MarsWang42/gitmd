import { useState, useEffect, useCallback, useMemo } from "react";
import {
  fetchRepoTree,
  fetchFileContent,
  buildTree,
  buildWikilinkIndex,
  resolveWikilink,
  type TreeNode,
  type TreeItem,
  type WikilinkIndex,
} from "@/lib/github";

function parseRepoInput(input: string): { owner: string; name: string } | null {
  const trimmed = input
    .trim()
    .replace(/^https?:\/\/github\.com\//, "")
    .replace(/\/$/, "")
    .replace(/\.git$/, "");
  const parts = trimmed.split("/");
  if (parts.length < 2 || !parts[0] || !parts[1]) return null;
  return { owner: parts[0], name: parts[1] };
}

function initExpandedPaths(tree: TreeNode[]): Set<string> {
  return new Set(tree.filter((n) => n.type === "tree").map((n) => n.path));
}

export function useRepo(githubToken?: string | null, authLoading?: boolean) {
  const [repoInput, setRepoInput] = useState("");
  const [repo, setRepo] = useState<{ owner: string; name: string } | null>(null);
  const [tree, setTree] = useState<TreeNode[]>([]);
  const [rawItems, setRawItems] = useState<TreeItem[]>([]);
  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const [content, setContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [fileLoading, setFileLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedPaths, setExpandedPaths] = useState<Set<string>>(new Set());

  const wikilinkIndex = useMemo(() => buildWikilinkIndex(rawItems), [rawItems]);

  const resolveWikilinkFn = useCallback(
    (target: string) => resolveWikilink(target, wikilinkIndex, selectedPath),
    [wikilinkIndex, selectedPath]
  );

  const applyRepoData = useCallback(
    (owner: string, name: string, items: TreeItem[]) => {
      setRawItems(items);
      const built = buildTree(items);
      setTree(built);
      setExpandedPaths(initExpandedPaths(built));
      setRepo({ owner, name });
    },
    []
  );

  const loadRepo = useCallback(
    async (input: string) => {
      const parsed = parseRepoInput(input);
      if (!parsed) {
        setError("Enter a valid repository: owner/repo");
        return;
      }
      const { owner, name } = parsed;
      setLoading(true);
      setError(null);
      setContent(null);
      setSelectedPath(null);

      try {
        const items = await fetchRepoTree(owner, name, githubToken);
        applyRepoData(owner, name, items);
        window.history.replaceState(null, "", `?repo=${owner}/${name}`);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to load repository");
      } finally {
        setLoading(false);
      }
    },
    [applyRepoData, githubToken]
  );

  const loadFile = useCallback(
    async (path: string) => {
      if (!repo) return;
      setSelectedPath(path);
      setFileLoading(true);
      setError(null);

      try {
        const text = await fetchFileContent(repo.owner, repo.name, path, githubToken);
        setContent(text);
        window.history.replaceState(
          null,
          "",
          `?repo=${repo.owner}/${repo.name}&file=${path}`
        );
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to load file");
      } finally {
        setFileLoading(false);
      }
    },
    [repo, githubToken]
  );

  const toggleFolder = useCallback((path: string) => {
    setExpandedPaths((prev) => {
      const next = new Set(prev);
      if (next.has(path)) {
        next.delete(path);
      } else {
        next.add(path);
      }
      return next;
    });
  }, []);

  // Hydrate from URL on mount (wait for auth to finish loading first)
  useEffect(() => {
    if (authLoading) return;

    const params = new URLSearchParams(window.location.search);
    const repoParam = params.get("repo");
    const fileParam = params.get("file");
    if (!repoParam) return;

    const parsed = parseRepoInput(repoParam);
    if (!parsed) return;

    setRepoInput(repoParam);
    setError(null);
    const { owner, name } = parsed;

    fetchRepoTree(owner, name, githubToken)
      .then((items) => {
        applyRepoData(owner, name, items);
        if (fileParam) {
          return fetchFileContent(owner, name, fileParam, githubToken).then((text) => {
            setContent(text);
            setSelectedPath(fileParam);
          });
        }
      })
      .catch((e) => {
        setError(e instanceof Error ? e.message : "Failed to load repository");
      });
  }, [applyRepoData, githubToken, authLoading]);

  return {
    repoInput,
    setRepoInput,
    repo,
    tree,
    selectedPath,
    content,
    loading,
    fileLoading,
    error,
    expandedPaths,
    wikilinkIndex,
    resolveWikilinkFn,
    loadRepo,
    loadFile,
    toggleFolder,
  };
}
