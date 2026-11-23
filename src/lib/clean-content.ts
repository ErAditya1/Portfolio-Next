/**
 * Make admin-pasted post/project content safe to drop inside an existing page.
 *
 * Some content was pasted as a whole HTML document (doctype, <head>, Tailwind CDN <script>)
 * or as JSX (className=, {/* comments *\/}), and some starts with its own <h1>/# heading.
 * The page already renders the title as the only H1, so anything here is demoted to H2.
 */
export function cleanHtmlContent(html: string): string {
  if (!html) return "";
  return html
    .replace(/<!DOCTYPE[^>]*>/gi, "")
    .replace(/<head[\s\S]*?<\/head>/gi, "")
    .replace(/<\/?(html|body|main)\b[^>]*>/gi, "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<footer[\s\S]*?<\/footer>/gi, "")
    .replace(/\{\s*\/\*[\s\S]*?\*\/\s*\}/g, "") // JSX comments rendered as text
    .replace(/\sclassName=/g, " class=")
    .replace(/<h1(\s[^>]*)?>/gi, "<h2$1>")
    .replace(/<\/h1>/gi, "</h2>")
    .trim();
}

/** Demote markdown "# Title" lines to "## " (outside code fences). */
export function demoteMarkdownH1(md: string): string {
  if (!md) return "";
  return md
    .split(/(```[\s\S]*?```)/g)
    .map((part) => (part.startsWith("```") ? part : part.replace(/^#(?!#)\s/gm, "## ")))
    .join("");
}
