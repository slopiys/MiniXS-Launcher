/**
 * Whether a build version string names a build made from source rather than a release:
 * `local` / `local-<sha>` (an exe added with "Add local build"), `dev`, or `source…`.
 * Version checks treat these as the newest MiniXS, since they can't be compared.
 */
export function isLocalOrSourceVersion(version: string | null | undefined): boolean {
  const raw = (version ?? "").trim().toLowerCase();
  return raw === "local" || raw.startsWith("local-") || raw === "dev" || raw.startsWith("source");
}
