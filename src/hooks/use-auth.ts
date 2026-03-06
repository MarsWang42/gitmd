import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import type { User } from "@supabase/supabase-js";

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [githubToken, setGithubToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fetch token from DB for a given user
    async function fetchStoredToken(userId: string) {
      const { data } = await supabase
        .from("github_tokens")
        .select("github_token")
        .eq("user_id", userId)
        .single();
      if (data?.github_token) {
        setGithubToken(data.github_token);
      }
    }

    // Check existing session on mount
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setUser(session.user);
        fetchStoredToken(session.user.id);
      }
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === "SIGNED_IN" && session) {
        setUser(session.user);

        // provider_token is only available on the initial OAuth callback
        if (session.provider_token) {
          setGithubToken(session.provider_token);
          await supabase.from("github_tokens").upsert({
            user_id: session.user.id,
            github_token: session.provider_token,
            updated_at: new Date().toISOString(),
          });
        } else {
          await fetchStoredToken(session.user.id);
        }
      }

      if (event === "SIGNED_OUT") {
        setUser(null);
        setGithubToken(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  async function signIn() {
    await supabase.auth.signInWithOAuth({
      provider: "github",
      options: {
        scopes: "repo",
        redirectTo: window.location.origin,
      },
    });
  }

  async function signOut() {
    await supabase.auth.signOut();
  }

  return { user, githubToken, loading, signIn, signOut };
}
