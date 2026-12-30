import "server-only";
import { parsePublicGithubRepository } from "@/lib/agents/github-security";

const GITHUB_API = "https://api.github.com";

export async function readPublicGithubRepository(repositoryUrl: string) {
  const parsed = parsePublicGithubRepository(repositoryUrl);
  const owner = encodeURIComponent(parsed.owner);
  const repo = encodeURIComponent(parsed.repo);
  const headers: HeadersInit = { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "Pramana-Project-Evidence" };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const readJson = async (path: string) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const response = await fetch(`${GITHUB_API}${path}`, { headers, signal: controller.signal, cache: "no-store", redirect: "error" });
      if (!response.ok) throw new Error(response.status === 404 ? "Repository not found or not public." : "GitHub could not return repository evidence.");
      const size = Number(response.headers.get("content-length") || 0);
      if (size > 256_000) throw new Error("GitHub response was too large to inspect safely.");
      return await response.json();
    } finally { clearTimeout(timer); }
  };
  const [repository, languages, commits, contributors, readme] = await Promise.all([
    readJson(`/repos/${owner}/${repo}`), readJson(`/repos/${owner}/${repo}/languages`), readJson(`/repos/${owner}/${repo}/commits?per_page=1`),
    readJson(`/repos/${owner}/${repo}/contributors?per_page=1`),
    readJson(`/repos/${owner}/${repo}/readme`).catch(() => null),
  ]);
  const readmeText = typeof readme?.content === "string" ? Buffer.from(readme.content, "base64").toString("utf8").slice(0, 24_000) : "";
  const lastCommitDate = commits?.[0]?.commit?.committer?.date || commits?.[0]?.commit?.author?.date || null;
  return {
    techStack: Object.keys(languages || {}).slice(0, 20),
    activitySummary: `${repository.stargazers_count || 0} stars · ${repository.open_issues_count || 0} open issues · ${repository.forks_count || 0} forks. Repository activity is not proof of an individual’s authorship.`,
    readmeQuality: readmeText.length > 2000 ? "high" : readmeText.length > 200 ? "medium" : readmeText ? "low" : "unknown",
    demoStatus: "not_checked",
    flags: repository.archived ? ["Repository is archived."] : [],
    notes: "Public repository metadata only. A mentor must review contribution evidence before verifying work.",
    facts: { commits: null, contributors: Number.isFinite(contributors?.length) ? contributors.length : null, lastCommit: lastCommitDate },
  };
}
