// Compatibility exports for any code using the previous helper names.
import { getApiBaseUrl } from "@/lib/api";

export const backendUrl = getApiBaseUrl();
export { getGithubLoginUrl as getGitHubLoginUrl } from "@/lib/api";
