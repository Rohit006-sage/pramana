import { NextRequest, NextResponse } from "next/server";
import { getAgentPrincipal } from "@/lib/agents/auth";
import { getAgentDefinition } from "@/lib/agents/catalogue";
import { readPublicGithubRepository } from "@/lib/agents/github";
import { runAgent, type AgentName } from "@/lib/agents/runtime";
import { requireSameOrigin } from "@/lib/api/same-origin";

export async function POST(request: NextRequest, context: { params: Promise<{ agent: string }> }) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const { agent } = await context.params;
  const definition = getAgentDefinition(agent);
  if (!definition) return NextResponse.json({ error: "Unknown assistant." }, { status: 404 });
  const principal = await getAgentPrincipal();
  if (!principal) return NextResponse.json({ error: "Sign in to use this assistant." }, { status: 401 });
  if (definition.adminOnly && principal.role !== "admin") return NextResponse.json({ error: "Administrator access is required." }, { status: 403 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Send a valid JSON request." }, { status: 400 }); }
  const parsed = definition.input.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Some fields need attention.", details: parsed.error.issues.map(issue => ({ path: issue.path.join("."), message: issue.message })) }, { status: 400 });
  const input = parsed.data as Record<string, unknown>;

  if (agent === "project-evidence") {
    try {
      const evidence = await readPublicGithubRepository(String(input.repositoryUrl));
      const result = await runAgent({ agent: agent as AgentName, userId: principal.userId, supabase: principal.supabase, input: { repositoryUrl: input.repositoryUrl, facts: evidence }, schema: definition.output, fallback: () => evidence, canUseModel: !principal.demo });
      return NextResponse.json(result);
    } catch (error) {
      return NextResponse.json({ error: error instanceof Error ? error.message : "Could not read public repository evidence." }, { status: 422 });
    }
  }

  const modelMayHelp = !principal.demo && !["talent-scout", "compare", "placement-insights"].includes(agent);
  const result = await runAgent({ agent: agent as AgentName, userId: principal.userId, supabase: principal.supabase, input: parsed.data, schema: definition.output, fallback: () => definition.fallback(input), canUseModel: modelMayHelp });
  return NextResponse.json(result);
}
