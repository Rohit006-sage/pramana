export function parsePublicGithubRepository(repositoryUrl: string) {
  let parsed: URL;
  try { parsed = new URL(repositoryUrl); } catch { throw new Error("Enter a valid GitHub repository URL."); }
  const parts = parsed.pathname.split("/").filter(Boolean);
  if (parsed.protocol !== "https:" || parsed.hostname.toLowerCase() !== "github.com" || parsed.port || parsed.username || parsed.password || parts.length !== 2 || parts[0].startsWith(".") || parts[1].startsWith(".")) {
    throw new Error("Only public repositories hosted on github.com are supported.");
  }
  const owner = parts[0];
  const repo = parts[1].replace(/\.git$/i, "");
  if (!/^[A-Za-z0-9-]{1,39}$/.test(owner) || !/^[A-Za-z0-9_.-]{1,100}$/.test(repo) || repo === "." || repo === "..") {
    throw new Error("That GitHub repository address is not valid.");
  }
  return { owner, repo };
}
