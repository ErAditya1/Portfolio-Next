import Link from "next/link";
import { formatDistanceToNowStrict } from "date-fns";
import { ArrowUpRight, Flame, GitCommitHorizontal, GitPullRequest, Github, Star, Trophy } from "lucide-react";
import { Container } from "@/components/Container";
import { getGitHubActivity, type ContributionDay } from "@/lib/github";

const LEVEL_CLASS: Record<ContributionDay["level"], string> = {
  0: "bg-muted dark:bg-white/[0.06]",
  1: "bg-indigo-200 dark:bg-indigo-900",
  2: "bg-indigo-400 dark:bg-indigo-700",
  3: "bg-indigo-500 dark:bg-indigo-500",
  4: "bg-violet-600 dark:bg-violet-400",
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const nf = new Intl.NumberFormat("en-IN");

/** Month label above the first week that starts in a new month. */
function monthLabels(weeks: ContributionDay[][]) {
  let last = -1;
  return weeks.map((w, i) => {
    const m = new Date(w[0].date + "T00:00:00Z").getUTCMonth();
    if (m === last) return "";
    last = m;
    return i > weeks.length - 3 ? "" : MONTHS[m];
  });
}

function Stat({ icon, label, value, hint }: { icon: React.ReactNode; label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
      <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
        {icon}
        {label}
      </div>
      <div className="mt-2 text-2xl md:text-3xl font-black text-foreground tabular-nums">{value}</div>
      {hint && <div className="mt-0.5 text-xs text-muted-foreground">{hint}</div>}
    </div>
  );
}

export async function GitHubActivitySection() {
  const a = await getGitHubActivity();
  if (!a) return null;

  const labels = monthLabels(a.weeks);
  const updated = formatDistanceToNowStrict(new Date(a.fetchedAt), { addSuffix: true });

  return (
    <section id="github" className="py-12 md:py-20 relative overflow-hidden" aria-labelledby="github-heading">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[650px] h-[350px] bg-indigo-500/5 rounded-full blur-[140px] pointer-events-none -z-10" />
      <Container>
        <div className="space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-xs font-bold uppercase tracking-widest">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                </span>
                Live from GitHub
              </div>
              <h2 id="github-heading" className="text-3xl md:text-5xl font-black text-foreground tracking-tight">
                Shipping code <span className="text-gradient">every week</span>
              </h2>
              <p className="text-sm md:text-base text-muted-foreground">
                {nf.format(a.year.totalContributions)} contributions in the last year, pulled straight from GitHub. Most of
                my client work lives in private repositories, so it shows up here as activity rather than code.
              </p>
            </div>
            <Link
              href={a.profileUrl}
              target="_blank"
              rel="noopener noreferrer me"
              className="group px-5 py-3 rounded-2xl bg-card border border-border hover:border-indigo-500/40 text-foreground text-xs font-bold flex items-center gap-2 transition-all shadow-sm shrink-0 hover:bg-accent"
            >
              <Github className="w-4 h-4" />
              @{a.username}
              <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform text-indigo-500" />
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
            <Stat icon={<GitCommitHorizontal className="h-3.5 w-3.5" />} label="Contributions" value={nf.format(a.year.totalContributions)} hint="last 12 months" />
            <Stat icon={<Flame className="h-3.5 w-3.5 text-orange-500" />} label="Current streak" value={`${a.streak.current} ${a.streak.current === 1 ? "day" : "days"}`} hint={`${a.streak.activeDays} active days this year`} />
            <Stat icon={<Trophy className="h-3.5 w-3.5 text-amber-500" />} label="Longest streak" value={`${a.streak.longest} days`} hint="in the last 12 months" />
            <Stat icon={<GitPullRequest className="h-3.5 w-3.5" />} label="Public repos" value={nf.format(a.publicRepos)} hint={`${nf.format(a.year.pullRequests)} pull requests this year`} />
          </div>

          <div className="rounded-2xl border border-border bg-card p-4 md:p-6 shadow-sm">
            <div className="flex items-center justify-between gap-4 mb-4">
              <h3 className="text-sm font-bold text-foreground">Contribution activity</h3>
              <span className="text-[11px] text-muted-foreground">Updated {updated}</span>
            </div>
            {/* RTL scroll container keeps the most recent weeks visible on small screens. */}
            <div className="overflow-x-auto pb-1 [direction:rtl]" role="img" aria-label={`${a.year.totalContributions} GitHub contributions in the last year`}>
              <div className="inline-block [direction:ltr]">
                <div className="flex gap-[3px] mb-1.5 text-[10px] text-muted-foreground">
                  {labels.map((l, i) => (
                    <div key={i} className="w-[11px] md:w-[13px] whitespace-nowrap">{l}</div>
                  ))}
                </div>
                <div className="flex gap-[3px]">
                  {a.weeks.map((w, i) => (
                    <div key={i} className="flex flex-col gap-[3px]">
                      {w.map((d) => (
                        <div
                          key={d.date}
                          title={`${d.count} contribution${d.count === 1 ? "" : "s"} on ${d.date}`}
                          className={`h-[11px] w-[11px] md:h-[13px] md:w-[13px] rounded-[3px] ${LEVEL_CLASS[d.level]}`}
                        />
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-end gap-1.5 text-[10px] text-muted-foreground">
              Less
              {([0, 1, 2, 3, 4] as const).map((l) => (
                <span key={l} className={`h-[11px] w-[11px] rounded-[3px] ${LEVEL_CLASS[l]}`} />
              ))}
              More
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-[2fr_3fr]">
            <div className="rounded-2xl border border-border bg-card p-4 md:p-6 shadow-sm">
              <h3 className="text-sm font-bold text-foreground mb-4">Top languages in public repos</h3>
              <div className="flex h-2.5 overflow-hidden rounded-full bg-muted">
                {a.topLanguages.map((l) => (
                  <span key={l.name} style={{ width: `${l.percent}%`, backgroundColor: l.color ?? "#6366f1" }} />
                ))}
              </div>
              <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2">
                {a.topLanguages.map((l) => (
                  <li key={l.name} className="flex items-center gap-2 text-sm">
                    <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: l.color ?? "#6366f1" }} />
                    <span className="text-foreground font-medium truncate">{l.name}</span>
                    <span className="ml-auto text-muted-foreground tabular-nums">{l.percent}%</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-border bg-card p-4 md:p-6 shadow-sm">
              <h3 className="text-sm font-bold text-foreground mb-4">Recently updated public repos</h3>
              <ul className="divide-y divide-border">
                {a.recentRepos.slice(0, 5).map((r) => (
                  <li key={r.name} className="py-2.5 first:pt-0 last:pb-0">
                    <a href={r.url} target="_blank" rel="noopener noreferrer" className="group flex items-start gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-foreground group-hover:text-indigo-500 transition-colors truncate">{r.name}</span>
                          <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                        </div>
                        {r.description && <p className="text-xs text-muted-foreground line-clamp-1">{r.description}</p>}
                      </div>
                      <div className="flex items-center gap-3 text-[11px] text-muted-foreground shrink-0 pt-0.5">
                        {r.language && (
                          <span className="hidden sm:inline-flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: r.languageColor ?? "#6366f1" }} />
                            {r.language}
                          </span>
                        )}
                        {r.stars > 0 && (
                          <span className="inline-flex items-center gap-1">
                            <Star className="h-3 w-3" />
                            {r.stars}
                          </span>
                        )}
                        <span>{formatDistanceToNowStrict(new Date(r.pushedAt), { addSuffix: true })}</span>
                      </div>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
