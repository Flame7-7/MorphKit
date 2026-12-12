import { LaunchMorphKit } from "@/components/launch-morphkit";

export const dynamic = "force-static";

export default async function Page() {
  let stars: number | undefined;
  try {
    const token = process.env.MORPHKIT_GITHUB_TOKEN;
    const response = await fetch("https://api.github.com/repos/Flame7-7/MorphKit", {
      cache: "force-cache",
      signal: AbortSignal.timeout(2000),
      headers: token ? { Authorization: "Bearer " + token } : undefined,
    });
    if (response.ok) {
      const { stargazers_count } = await response.json();
      if (typeof stargazers_count === "number" && Number.isSafeInteger(stargazers_count) && stargazers_count >= 0) stars = stargazers_count;
    }
  } catch { /* The source link is still available in network-restricted builds. */ }
  return <LaunchMorphKit stars={stars} />;
}
