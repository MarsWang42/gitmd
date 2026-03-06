# GitMD

A clean, mobile-friendly web reader for markdown files in public GitHub repositories. Built for reading Obsidian vaults on the go.

## Features

- **Repository browsing** — Enter any public `owner/repo` (or paste a full GitHub URL) to load its file tree
- **Markdown rendering** — GFM tables, task lists, syntax-highlighted code blocks via `react-markdown` + `rehype-highlight`
- **Wikilink support** — Obsidian-style `[[Page]]`, `[[Page|Display Text]]`, and `[[Page#Heading]]` links resolve and navigate within the app
- **File tree sidebar** — Collapsible folder structure with sticky open/close state, powered by shadcn/ui Sidebar
- **Mobile-first** — Offcanvas sidebar, auto-hiding sticky header (reappears on scroll-up), responsive layout
- **Dark mode** — System-aware with manual toggle, persisted via `next-themes`
- **URL state** — Repo and file path are stored in query params (`?repo=owner/repo&file=path/to/file.md`) for bookmarking and sharing

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Project Structure

```
src/
  app/
    layout.tsx          # Root layout with theme + tooltip providers
    page.tsx            # Main page — composes sidebar, header, and content
    globals.css         # Tailwind v4 + shadcn theme variables
  components/
    FileTree.tsx        # Recursive file tree using shadcn SidebarMenu
    MarkdownViewer.tsx  # Markdown renderer with wikilink click handling
    ThemeProvider.tsx    # next-themes wrapper
    ThemeToggle.tsx     # Light/dark toggle button
    ui/                 # shadcn/ui components
  hooks/
    use-repo.ts         # Core state: repo loading, file fetching, wikilinks
    use-scroll-direction.ts  # Header show/hide on scroll
    use-mobile.ts       # shadcn mobile detection hook
  lib/
    github.ts           # GitHub API client, tree builder, wikilink index
    remark-wikilinks.ts # Remark plugin for [[wikilink]] syntax
    utils.ts            # shadcn cn() utility
```

## GitHub OAuth (optional — for private repos)

GitMD supports GitHub OAuth login via Supabase so you can browse private repositories.

### 1. Create a Supabase project

Go to [supabase.com](https://supabase.com) and create a new project.

### 2. Enable GitHub OAuth provider

In your Supabase dashboard: **Authentication > Providers > GitHub**

- Create a GitHub OAuth App at [github.com/settings/developers](https://github.com/settings/developers)
- Set the callback URL to `<your-supabase-url>/auth/v1/callback`
- Copy the Client ID and Client Secret into the Supabase provider settings
- Under "Scopes", make sure to request `repo` for private repository access

### 3. Create the `github_tokens` table

Run this SQL in the Supabase SQL Editor:

```sql
create table github_tokens (
  user_id uuid primary key references auth.users(id) on delete cascade,
  github_token text not null,
  updated_at timestamptz default now()
);

alter table github_tokens enable row level security;

create policy "Users can read own token"
  on github_tokens for select
  using (auth.uid() = user_id);

create policy "Users can upsert own token"
  on github_tokens for insert
  with check (auth.uid() = user_id);

create policy "Users can update own token"
  on github_tokens for update
  using (auth.uid() = user_id);
```

### 4. Set environment variables

Copy `.env.local.example` to `.env.local` and fill in your Supabase project URL and API key (the `anon` key for older projects, or the publishable key `sb_publishable_...` for projects created after June 2025). Both are found under **Settings > API Keys**:

```bash
cp .env.local.example .env.local
```

## Deploy

Deploy to Vercel with zero config:

```bash
npx vercel
```

Or connect your GitHub repo to [Vercel](https://vercel.com/new) for automatic deployments on push.

## Tech Stack

- [Next.js 16](https://nextjs.org) with App Router + Turbopack
- [Tailwind CSS v4](https://tailwindcss.com)
- [shadcn/ui](https://ui.shadcn.com)
- [react-markdown](https://github.com/remarkjs/react-markdown) + remark-gfm + rehype-highlight
- [next-themes](https://github.com/pacocoursey/next-themes)
