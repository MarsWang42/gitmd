export interface TreeItem {
  path: string;
  type: "blob" | "tree";
  sha: string;
  size?: number;
}

export interface TreeNode {
  name: string;
  path: string;
  type: "blob" | "tree";
  children: TreeNode[];
}

const API = "https://api.github.com";

function authHeaders(token?: string | null): Record<string, string> {
  return token ? { Authorization: `token ${token}` } : {};
}

async function fetchWithBranchFallback(
  buildUrl: (branch: string) => string,
  token?: string | null,
  extraHeaders?: Record<string, string>
): Promise<Response> {
  const headers = { ...authHeaders(token), ...extraHeaders };
  const res = await fetch(buildUrl("main"), { headers });
  if (res.ok) return res;
  if (res.status === 404) {
    const fallback = await fetch(buildUrl("master"), { headers });
    if (fallback.ok) return fallback;
  }
  throw new Error(`GitHub API error: ${res.status}`);
}

export async function fetchRepoTree(
  owner: string,
  repo: string,
  token?: string | null
): Promise<TreeItem[]> {
  const res = await fetchWithBranchFallback(
    (branch) => `${API}/repos/${owner}/${repo}/git/trees/${branch}?recursive=1`,
    token
  );
  const data = await res.json();
  return data.tree;
}

export async function fetchFileContent(
  owner: string,
  repo: string,
  path: string,
  token?: string | null
): Promise<string> {
  if (token) {
    // Use API with Accept: raw to avoid CORS preflight issues on raw.githubusercontent.com
    const res = await fetchWithBranchFallback(
      (branch) =>
        `${API}/repos/${owner}/${repo}/contents/${path}?ref=${branch}`,
      token,
      { Accept: "application/vnd.github.raw+json" }
    );
    return res.text();
  }
  const res = await fetchWithBranchFallback(
    (branch) =>
      `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${path}`
  );
  return res.text();
}

export interface WikilinkIndex {
  byName: Map<string, string[]>;
  byPath: Map<string, string>;
}

export function buildWikilinkIndex(items: TreeItem[]): WikilinkIndex {
  const byName = new Map<string, string[]>();
  const byPath = new Map<string, string>();

  for (const item of items) {
    if (item.type !== "blob") continue;

    const name = item.path.split("/").pop()!;
    const base = name.replace(/\.[^.]+$/, "").toLowerCase();
    const existing = byName.get(base);
    if (existing) {
      existing.push(item.path);
    } else {
      byName.set(base, [item.path]);
    }

    // Index by lowercased full path (with and without extension)
    byPath.set(item.path.toLowerCase(), item.path);
    const pathWithoutExt = item.path.replace(/\.[^.]+$/, "").toLowerCase();
    if (!byPath.has(pathWithoutExt)) {
      byPath.set(pathWithoutExt, item.path);
    }
  }

  return { byName, byPath };
}

export function resolveWikilink(
  target: string,
  index: WikilinkIndex,
  currentFilePath: string | null
): string | null {
  const withoutFragment = target.split("#")[0].trim();
  if (!withoutFragment) return currentFilePath;

  // For path-style links, use the O(1) path index
  if (withoutFragment.includes("/")) {
    const key = withoutFragment.toLowerCase();
    return index.byPath.get(key) ?? index.byPath.get(key + ".md") ?? null;
  }

  const key = withoutFragment.replace(/\.[^.]+$/, "").toLowerCase();
  const paths = index.byName.get(key);
  if (!paths || paths.length === 0) return null;
  if (paths.length === 1) return paths[0];

  if (currentFilePath) {
    const currentDir = currentFilePath.split("/").slice(0, -1).join("/");
    const sorted = [...paths].sort((a, b) => {
      const aShared = commonPrefixDepth(currentDir, a);
      const bShared = commonPrefixDepth(currentDir, b);
      return bShared - aShared;
    });
    return sorted[0];
  }

  return paths[0];
}

function commonPrefixDepth(dir: string, filePath: string): number {
  const dirParts = dir.split("/");
  const fileParts = filePath.split("/").slice(0, -1);
  let i = 0;
  while (i < dirParts.length && i < fileParts.length && dirParts[i] === fileParts[i]) i++;
  return i;
}

const SORT_COMPARATOR = (a: { type: string; name: string }, b: { type: string; name: string }) => {
  if (a.type !== b.type) return a.type === "tree" ? -1 : 1;
  return a.name.localeCompare(b.name);
};

export function buildTree(items: TreeItem[]): TreeNode[] {
  const root: TreeNode[] = [];
  const nodeMap = new Map<string, TreeNode>();

  // Sort so parents appear before children
  const sorted = [...items].sort((a, b) => a.path.localeCompare(b.path));

  for (const item of sorted) {
    const parts = item.path.split("/");
    const node: TreeNode = {
      name: parts[parts.length - 1],
      path: item.path,
      type: item.type,
      children: [],
    };
    nodeMap.set(item.path, node);

    if (parts.length === 1) {
      root.push(node);
    } else {
      const parentPath = parts.slice(0, -1).join("/");
      nodeMap.get(parentPath)?.children.push(node);
    }
  }

  function sortChildren(nodes: TreeNode[]) {
    nodes.sort(SORT_COMPARATOR);
    for (const n of nodes) {
      if (n.children.length) sortChildren(n.children);
    }
  }
  sortChildren(root);

  return root;
}
