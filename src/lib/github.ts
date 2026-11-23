/**
 * Live GitHub activity for the portfolio.
 *
 * One GraphQL call to the GitHub API, cached for 5 minutes (tag "github"), so the
 * homepage, the AI agent and the MCP server all share the same fresh numbers.
 *
 * Env:
 *   GITHUB_TOKEN                   fine-grained token, "Public repositories (read-only)" is enough.
 *                                  Without it getGitHubActivity() returns null and the UI hides the section.
 *   GITHUB_USERNAME                defaults to ErAditya1.
 *   GITHUB_LANGUAGE_EXCLUDE_REPOS  optional comma list of repos to leave out of "top languages".
 *   GITHUB_GRAPHQL_FIXTURE         dev only: path to a saved GraphQL response, used when no token is set.
 *
 * Privacy: only PUBLIC repositories are listed. Contribution totals include private
 * work as counts only, which GitHub already shows on the public profile.
 */
import { unstable_cache } from "next/cache";

export const GITHUB_USERNAME = process.env.GITHUB_USERNAME || "ErAditya1";
const REVALIDATE_SECONDS = 300;

export type ContributionDay = { date: string; count: number; level: 0 | 1 | 2 | 3 | 4 };

export type GitHubActivity = {
  username: string;
  name: string | null;
  avatarUrl: string;
  profileUrl: string;
  followers: number;
  publicRepos: number;
  memberSince: string;
  year: {
    totalContributions: number;
    commits: number;
    pullRequests: number;
    reviews: number;
    privateContributions: number;
  };
  streak: { current: number; longest: number; activeDays: number };
  /** 53 weeks × 7 days, oldest first. */
  weeks: ContributionDay[][];
  topLanguages: { name: string; color: string | null; percent: number }[];
  recentRepos: {
    name: string;
    description: string | null;
    url: string;
    homepage: string | null;
    language: string | null;
    languageColor: string | null;
    stars: number;
    pushedAt: string;
  }[];
  totalStars: number;
  fetchedAt: string;
};

const QUERY = `query($login: String!) {
  user(login: $login) {
    name avatarUrl url createdAt
    followers { totalCount }
    repositories(ownerAffiliations: OWNER, privacy: PUBLIC, isFork: false, first: 100, orderBy: { field: PUSHED_AT, direction: DESC }) {
      totalCount
      nodes {
        name description url homepageUrl stargazerCount pushedAt
        primaryLanguage { name color }
        languages(first: 6, orderBy: { field: SIZE, direction: DESC }) { edges { size node { name color } } }
      }
    }
    contributionsCollection {
      totalCommitContributions totalPullRequestContributions totalPullRequestReviewContributions restrictedContributionsCount
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount contributionLevel } }
      }
    }
  }
}`;

const LEVEL: Record<string, ContributionDay["level"]> = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

type RepoNode = {
  name: string;
  description: string | null;
  url: string;
  homepageUrl: string | null;
  stargazerCount: number;
  pushedAt: string;
  primaryLanguage: { name: string; color: string | null } | null;
  languages: { edges: { size: number; node: { name: string; color: string | null } }[] };
};

/** Current streak counts back from today (or yesterday, if today has no activity yet). */
function streaks(days: ContributionDay[]) {
  let longest = 0;
  let run = 0;
  for (const d of days) {
    run = d.count > 0 ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  let i = days.length - 1;
  if (i >= 0 && days[i].count === 0) i--;
  let current = 0;
  for (; i >= 0 && days[i].count > 0; i--) current++;
  return { current, longest, activeDays: days.filter((d) => d.count > 0).length };
}

/** Local development without a token: point GITHUB_GRAPHQL_FIXTURE at a saved response of QUERY. */
async function loadFixture(file: string) {
  const { readFile } = await import("node:fs/promises");
  return JSON.parse(await readFile(file, "utf8"));
}

async function fetchActivity(): Promise<GitHubActivity | null> {
  const token = process.env.GITHUB_TOKEN;
  const fixture = process.env.NODE_ENV !== "production" ? process.env.GITHUB_GRAPHQL_FIXTURE : undefined;
  let json;
  if (token) {
    const res = await fetch("https://api.github.com/graphql", {
      method: "POST",
      headers: {
        Authorization: `bearer ${token}`,
        "Content-Type": "application/json",
        "User-Agent": "eraditya-portfolio",
      },
      body: JSON.stringify({ query: QUERY, variables: { login: GITHUB_USERNAME } }),
      cache: "no-store", // caching is done by unstable_cache below
    });
    if (!res.ok) throw new Error(`GitHub API ${res.status}`);
    json = await res.json();
  } else if (fixture) {
    json = await loadFixture(fixture);
  } else {
    return null;
  }
  if (json.errors?.length) throw new Error(`GitHub API: ${json.errors[0].message}`);
  const u = json.data?.user;
  if (!u) return null;

  const cc = u.contributionsCollection;
  const weeks: ContributionDay[][] = cc.contributionCalendar.weeks.map(
    (w: { contributionDays: { date: string; contributionCount: number; contributionLevel: string }[] }) =>
      w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount, level: LEVEL[d.contributionLevel] ?? 0 }))
  );

  const repos: RepoNode[] = u.repositories.nodes;
  // Repos that hold someone else's code (imported copies) can be left out of the language mix.
  const skipLangs = new Set(
    (process.env.GITHUB_LANGUAGE_EXCLUDE_REPOS || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean)
  );
  const langBytes = new Map<string, { size: number; color: string | null }>();
  for (const r of repos.filter((x) => !skipLangs.has(x.name.toLowerCase()))) {
    for (const e of r.languages.edges) {
      const cur = langBytes.get(e.node.name) ?? { size: 0, color: e.node.color };
      cur.size += e.size;
      langBytes.set(e.node.name, cur);
    }
  }
  const totalBytes = [...langBytes.values()].reduce((s, l) => s + l.size, 0) || 1;
  const topLanguages = [...langBytes.entries()]
    .sort((a, b) => b[1].size - a[1].size)
    .slice(0, 6)
    .map(([name, l]) => ({ name, color: l.color, percent: Math.round((l.size / totalBytes) * 1000) / 10 }));

  return {
    username: GITHUB_USERNAME,
    name: u.name,
    avatarUrl: u.avatarUrl,
    profileUrl: u.url,
    followers: u.followers.totalCount,
    publicRepos: u.repositories.totalCount,
    memberSince: u.createdAt,
    year: {
      totalContributions: cc.contributionCalendar.totalContributions,
      commits: cc.totalCommitContributions,
      pullRequests: cc.totalPullRequestContributions,
      reviews: cc.totalPullRequestReviewContributions,
      privateContributions: cc.restrictedContributionsCount,
    },
    streak: streaks(weeks.flat()),
    weeks,
    topLanguages,
    recentRepos: repos.slice(0, 6).map((r) => ({
      name: r.name,
      description: r.description,
      url: r.url,
      homepage: r.homepageUrl || null,
      language: r.primaryLanguage?.name ?? null,
      languageColor: r.primaryLanguage?.color ?? null,
      stars: r.stargazerCount,
      pushedAt: r.pushedAt,
    })),
    totalStars: repos.reduce((s, r) => s + r.stargazerCount, 0),
    fetchedAt: new Date().toISOString(),
  };
}

const cachedActivity = unstable_cache(fetchActivity, ["github-activity", GITHUB_USERNAME], {
  revalidate: REVALIDATE_SECONDS,
  tags: ["github"],
});

/** Live GitHub stats, or null when no token is set or GitHub is unreachable. */
export async function getGitHubActivity(): Promise<GitHubActivity | null> {
  try {
    return await cachedActivity();
  } catch (e) {
    console.error("[github] activity fetch failed:", e);
    return null;
  }
}

/** Smaller payload for the AI agent and MCP: no 371-day calendar. */
export async function getGitHubSummary() {
  const a = await getGitHubActivity();
  if (!a) return null;
  const last30 = a.weeks.flat().slice(-30);
  return {
    username: a.username,
    profileUrl: a.profileUrl,
    avatarUrl: a.avatarUrl,
    followers: a.followers,
    publicRepos: a.publicRepos,
    totalStars: a.totalStars,
    memberSince: a.memberSince,
    lastYear: a.year,
    last30Days: last30.reduce((s, d) => s + d.count, 0),
    streak: a.streak,
    topLanguages: a.topLanguages,
    recentRepos: a.recentRepos,
    recentWeeks: a.weeks.slice(-12),
    fetchedAt: a.fetchedAt,
  };
}
