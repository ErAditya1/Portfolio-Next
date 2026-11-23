import type { Metadata } from "next";
import McpConnectClient from "@/components/public/McpConnectClient";
import { pageMeta } from "@/lib/seo/meta";

export const metadata: Metadata = pageMeta({
  title: "Connect your AI (MCP)",
  description:
    "Connect Claude, ChatGPT, Cursor, VS Code or Gemini CLI to Aditya Kumar's portfolio over MCP, with a one-click install, a CLI command or a copy-paste prompt.",
  path: "/mcp",
});

export default function McpPage() {
  const baseUrl = (process.env.NEXTAUTH_URL || "https://eraditya.vercel.app").replace(/\/$/, "");
  return <McpConnectClient endpoint={`${baseUrl}/api/mcp`} />;
}
