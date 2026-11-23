/**
 * Live GitHub stats card as an SVG image, for the GitHub profile README.
 *
 *   https://eraditya.vercel.app/api/github/card?theme=dark   (or theme=light)
 *
 * Same cached data as the homepage section (src/lib/github.ts). GitHub's image
 * proxy (camo) honours the Cache-Control header, so the README stays within minutes of live.
 */
import { getGitHubActivity, type GitHubActivity } from "@/lib/github";

export const revalidate = 300;

const THEMES = {
  dark: {
    bg: "#0b0f24", border: "#262b52", title: "#ffffff", text: "#e8e9f3", muted: "#8b90ad",
    accent: "#818cf8", accent2: "#c084fc",
    levels: ["#1a1f3d", "#312e81", "#4338ca", "#6366f1", "#a78bfa"],
  },
  light: {
    bg: "#ffffff", border: "#e4e4ef", title: "#0f172a", text: "#1e293b", muted: "#64748b",
    accent: "#4f46e5", accent2: "#9333ea",
    levels: ["#eef0f6", "#c7d2fe", "#818cf8", "#6366f1", "#7c3aed"],
  },
} as const;

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const nf = new Intl.NumberFormat("en-IN");
const FONT = `font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif"`;

function render(a: GitHubActivity, t: (typeof THEMES)[keyof typeof THEMES]) {
  const W = 840;
  const H = 300;
  const weeks = a.weeks.slice(-30);
  const cell = 11;
  const gap = 3;
  const gridX = 28;
  const gridY = 168;

  const stats = [
    { label: "Contributions (12 mo)", value: nf.format(a.year.totalContributions) },
    { label: "Current streak", value: `${a.streak.current}d` },
    { label: "Longest streak", value: `${a.streak.longest}d` },
    { label: "Commits (12 mo)", value: nf.format(a.year.commits) },
  ];

  const statSvg = stats
    .map((s, i) => {
      const x = 28 + i * 200;
      return `<text x="${x}" y="112" ${FONT} font-size="28" font-weight="800" fill="${t.title}">${esc(s.value)}</text>
<text x="${x}" y="134" ${FONT} font-size="12" fill="${t.muted}">${esc(s.label)}</text>`;
    })
    .join("");

  const grid = weeks
    .map((w, wi) =>
      w
        .map((d, di) => {
          const x = gridX + wi * (cell + gap);
          const y = gridY + di * (cell + gap);
          return `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="2.5" fill="${t.levels[d.level]}"><title>${d.count} on ${d.date}</title></rect>`;
        })
        .join("")
    )
    .join("");

  // Top languages: stacked bar + legend on the right.
  const lx = 480;
  const barW = W - lx - 28;
  let acc = 0;
  const langs = a.topLanguages.slice(0, 5);
  const totalPct = langs.reduce((s, l) => s + l.percent, 0) || 1;
  const bar = langs
    .map((l) => {
      const w = (l.percent / totalPct) * barW;
      const r = `<rect x="${lx + acc}" y="${gridY + 2}" width="${Math.max(w, 1)}" height="8" fill="${l.color ?? t.accent}"/>`;
      acc += w;
      return r;
    })
    .join("");
  const legend = langs
    .map((l, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = lx + col * (barW / 2);
      const y = gridY + 36 + row * 24;
      return `<circle cx="${x + 5}" cy="${y - 4}" r="5" fill="${l.color ?? t.accent}"/>
<text x="${x + 16}" y="${y}" ${FONT} font-size="13" fill="${t.text}">${esc(l.name)} <tspan fill="${t.muted}">${l.percent}%</tspan></text>`;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="t d">
<title id="t">${esc(a.name ?? a.username)}'s GitHub activity</title>
<desc id="d">${a.year.totalContributions} contributions in the last year, current streak ${a.streak.current} days, longest streak ${a.streak.longest} days.</desc>
<defs>
  <linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="${t.accent}"/><stop offset="1" stop-color="${t.accent2}"/></linearGradient>
  <clipPath id="bar"><rect x="${lx}" y="${gridY + 2}" width="${barW}" height="8" rx="4"/></clipPath>
</defs>
<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="16" fill="${t.bg}" stroke="${t.border}"/>
<rect x="0.5" y="0.5" width="${W - 1}" height="4" rx="2" fill="url(#g)"/>
<text x="28" y="48" ${FONT} font-size="18" font-weight="800" fill="${t.title}">GitHub activity · @${esc(a.username)}</text>
<circle cx="${W - 120}" cy="43" r="4" fill="#10b981"/>
<text x="${W - 110}" y="48" ${FONT} font-size="12" font-weight="700" fill="#10b981">LIVE DATA</text>
${statSvg}
<line x1="28" x2="${W - 28}" y1="152" y2="152" stroke="${t.border}"/>
${grid}
<text x="${lx}" y="${gridY - 4}" ${FONT} font-size="11" fill="${t.muted}" dy="-2">Top languages (public repos)</text>
<g clip-path="url(#bar)">${bar}</g>
${legend}
<text x="${W - 28}" y="${H - 16}" ${FONT} font-size="10" fill="${t.muted}" text-anchor="end">Last 30 weeks · eraditya.vercel.app</text>
</svg>`;
}

export async function GET(req: Request) {
  const theme = new URL(req.url).searchParams.get("theme") === "light" ? "light" : "dark";
  const a = await getGitHubActivity();
  const t = THEMES[theme];
  const svg = a
    ? render(a, t)
    : `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="80"><rect width="840" height="80" rx="16" fill="${t.bg}"/><text x="28" y="46" ${FONT} font-size="14" fill="${t.muted}">GitHub stats are refreshing. Check back in a minute.</text></svg>`;

  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": a ? "public, max-age=300, s-maxage=300, stale-while-revalidate=600" : "no-cache",
    },
  });
}
