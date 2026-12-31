
const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

export interface User {
  id: string;
  email: string;
  username: string;
  full_name: string;
  avatar_url: string | null;
  is_active: boolean;
  is_verified: boolean;
  created_at: string;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  retryOnAuth = true
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });

  if (res.status === 401 && retryOnAuth && !path.startsWith("/auth/")) {
    const refreshRes = await fetch(`${API_BASE}/auth/refresh`, {
      method: "POST",
      credentials: "include",
    });
    if (refreshRes.ok) {
      return apiFetch<T>(path, options, false);
    }
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: "Request failed" }));
    throw new Error(err.detail || `HTTP ${res.status}`);
  }

  return res.json() as Promise<T>;
}

export const authApi = {
  register: (body: {
    full_name: string;
    username: string;
    email: string;
    password: string;
  }) =>
    apiFetch<User>("/auth/register", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  login: (body: { email: string; password: string }) =>
    apiFetch<{ message: string }>("/auth/login", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  logout: () => apiFetch<{ message: string }>("/auth/logout", { method: "POST" }),
};

export const userApi = {
  me: () => apiFetch<User>("/users/me"),

  updateMe: (body: { full_name?: string; avatar_url?: string | null }) =>
    apiFetch<User>("/users/me", {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  search: (q: string) =>
    apiFetch<User[]>(`/users/search?q=${encodeURIComponent(q)}`),
};


const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://127.0.0.1:8000";


export interface CallPeer {
  id: string;
  full_name: string;
  username: string;
  avatar_url: string | null;
}

export interface CallHistoryItem {
  id: string;
  call_type: "audio" | "video";
  status: "ringing" | "ongoing" | "completed" | "missed" | "declined";
  direction: "outgoing" | "incoming";
  peer: CallPeer;
  started_at: string | null;
  ended_at: string | null;
  duration_seconds: number | null;
  created_at: string;
  recording_url: string | null;
}


export type CallFilter = "all" | "missed" | "incoming" | "outgoing";

export const callApi = {
  history: (params?: { filter?: CallFilter; limit?: number; offset?: number }) => {
    const query = new URLSearchParams();
    if (params?.filter) query.set("filter", params.filter);
    query.set("limit", String(params?.limit ?? 20));
    if (params?.offset) query.set("offset", String(params.offset));
    return apiFetch<CallHistoryItem[]>(`/calls?${query.toString()}`);
  },
};



export interface ChatMessage {
  id: string;
  sender_id: string;
  receiver_id: string;
  body: string;
  is_read: boolean;
  created_at: string;
}

export const messageApi = {
  unreadCounts: () => apiFetch<Record<string, number>>("/messages/unread-counts"),
  conversation: (peerId: string, limit = 30, offset = 0) =>
    apiFetch<ChatMessage[]>(
      `/messages/${peerId}?limit=${limit}&offset=${offset}`
    ),
};


function resolveRecordingUrl(recordingUrl?: string | null): string | null {
  if (!recordingUrl) return null;
  if (recordingUrl.startsWith("http://") || recordingUrl.startsWith("https://")) {
    return recordingUrl;
  }
  return `${API_BASE_URL}${recordingUrl}`;
}


export async function getCallHistory(params: {
  filter?: "all" | "missed" | "incoming" | "outgoing";
  limit?: number;
  offset?: number;
} = {}): Promise<CallHistoryItem[]> {
  const { filter = "all", limit = 20, offset = 0 } = params;
  const query = new URLSearchParams({
    filter,
    limit: String(limit),
    offset: String(offset),
  }); 

  const res = await fetch(`${API_BASE}/api/v1/calls?${query.toString()}`, {
    credentials: "include",
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch call history (${res.status})`);
  }

  return res.json();
}