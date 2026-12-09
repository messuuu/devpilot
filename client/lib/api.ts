export type IndexStatus = "PENDING" | "INDEXING" | "READY" | "FAILED";
export type MessageRole = "USER" | "ASSISTANT";

export type User = {
  id: string;
  githubId: number;
  githubUsername: string;
  displayName: string;
  avatarUrl: string | null;
};

export type Repository = {
  id: string;
  githubRepoId: number;
  owner: string;
  name: string;
  fullName: string;
  isPrivate: boolean;
  defaultBranch: string;
  language: string | null;
  htmlUrl: string | null;
  description: string | null;
  indexStatus: IndexStatus;
  indexedAt?: string | null;
  chunkCount?: number;
  filesTotal: number;
  filesProcessed: number;
  errorMessage: string | null;
};

export type IndexStatusResponse = {
  repositoryId: string;
  status: IndexStatus;
  filesTotal: number;
  filesProcessed: number;
  chunkCount: number;
  indexedAt: string | null;
  errorMessage: string | null;
};

export type Citation = {
  filePath: string | null;
  startLine: number | null;
  endLine: number | null;
  language: string | null;
};

export type ChatSession = {
  id: string;
  repositoryId: string;
  title: string;
  createdAt: string;
};

export type ChatMessage = {
  id: string;
  role: MessageRole;
  content: string;
  citations: Citation[];
  createdAt: string;
};

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function getApiBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    "http://localhost:8080"
  ).replace(/\/+$/, "");
}

export function getGithubLoginUrl(): string {
  return `${getApiBaseUrl()}/oauth2/authorization/github`;
}

async function parseError(response: Response): Promise<string> {
  try {
    const data: unknown = await response.json();

    if (data && typeof data === "object") {
      for (const key of ["message", "error", "detail"] as const) {
        const value = (data as Record<string, unknown>)[key];
        if (typeof value === "string" && value.trim()) {
          return value;
        }
      }
    }
  } catch {
    // The response may be empty or contain something other than JSON.
  }

  return response.statusText || `Request failed (${response.status})`;
}

export async function apiFetch<T>(
  path: string,
  init?: RequestInit
): Promise<T> {
  const headers = new Headers(init?.headers);

  if (typeof init?.body === "string" && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    cache: "no-store",
    ...init,
    credentials: "include",
    headers,
  });

  if (!response.ok) {
    throw new ApiError(response.status, await parseError(response));
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

type CsrfToken = {
  headerName: string;
  token: string;
};

async function getCsrfHeaders(): Promise<Record<string, string>> {
  const csrf = await apiFetch<CsrfToken>("/api/auth/csrf");
  return { [csrf.headerName]: csrf.token };
}

export const api = {
  me: (signal?: AbortSignal) =>
    apiFetch<User>("/api/auth/me", { signal }),

  logout: async (): Promise<void> => {
    const csrfHeaders = await getCsrfHeaders();

    await apiFetch<void>("/api/auth/logout", {
      method: "POST",
      headers: csrfHeaders,
    });
  },

  listRepos: (refresh = true, signal?: AbortSignal) =>
    apiFetch<Repository[]>(`/api/repos?refresh=${refresh}`, { signal }),

  getRepo: (id: string, signal?: AbortSignal) =>
    apiFetch<Repository>(
      `/api/repos/${encodeURIComponent(id)}`,
      { signal }
    ),

  startIndex: async (id: string): Promise<Repository> => {
    const csrfHeaders = await getCsrfHeaders();

    return apiFetch<Repository>(
      `/api/repos/${encodeURIComponent(id)}/index`,
      {
        method: "POST",
        headers: csrfHeaders,
      }
    );
  },

  indexStatus: (id: string, signal?: AbortSignal) =>
    apiFetch<IndexStatusResponse>(
      `/api/repos/${encodeURIComponent(id)}/status`,
      { signal }
    ),

  createSession: async (
    repositoryId: string,
    title: string
  ): Promise<ChatSession> => {
    const csrfHeaders = await getCsrfHeaders();

    return apiFetch<ChatSession>("/api/chat/sessions", {
      method: "POST",
      headers: csrfHeaders,
      body: JSON.stringify({ repositoryId, title }),
    });
  },

  listSessions: (repositoryId: string, signal?: AbortSignal) =>
    apiFetch<ChatSession[]>(
      `/api/chat/sessions?repositoryId=${encodeURIComponent(repositoryId)}`,
      { signal }
    ),

  getMessages: (sessionId: string, signal?: AbortSignal) =>
    apiFetch<ChatMessage[]>(
      `/api/chat/sessions/${encodeURIComponent(sessionId)}`,
      { signal }
    ),

  sendMessage: async (
    sessionId: string,
    content: string,
    signal?: AbortSignal
  ): Promise<Response> => {
    const csrfHeaders = await getCsrfHeaders();
    const headers = new Headers(csrfHeaders);

    headers.set("Content-Type", "application/json");
    headers.set("Accept", "text/event-stream");

    const response = await fetch(
      `${getApiBaseUrl()}/api/chat/sessions/${encodeURIComponent(sessionId)}/messages`,
      {
        method: "POST",
        credentials: "include",
        cache: "no-store",
        headers,
        body: JSON.stringify({ content }),
        signal,
      }
    );

    if (!response.ok) {
      throw new ApiError(response.status, await parseError(response));
    }

    return response;
  },
};