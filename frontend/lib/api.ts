const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

function getTokens() {
  if (typeof window === "undefined") return { accessToken: null, refreshToken: null };
  return {
    accessToken: localStorage.getItem("accessToken"),
    refreshToken: localStorage.getItem("refreshToken"),
  };
}

function setTokens(accessToken: string, refreshToken: string) {
  localStorage.setItem("accessToken", accessToken);
  localStorage.setItem("refreshToken", refreshToken);
}

function clearTokens() {
  localStorage.removeItem("accessToken");
  localStorage.removeItem("refreshToken");
  localStorage.removeItem("user");
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const { accessToken } = getTokens();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init?.headers as Record<string, string>),
  };
  if (accessToken) headers["Authorization"] = `Bearer ${accessToken}`;

  const res = await fetch(`${API_URL}${path}`, { ...init, headers });

  if (res.status === 401 && accessToken) {
    const { refreshToken } = getTokens();
    if (refreshToken) {
      try {
        const refreshRes = await fetch(`${API_URL}/api/v1/auth/refresh`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refreshToken }),
        });
        if (refreshRes.ok) {
          const refreshData = await refreshRes.json();
          setTokens(refreshData.data.accessToken, refreshData.data.refreshToken);
          headers["Authorization"] = `Bearer ${refreshData.data.accessToken}`;
          const retryRes = await fetch(`${API_URL}${path}`, { ...init, headers });
          if (!retryRes.ok) {
            const errBody = await retryRes.json().catch(() => ({}));
            throw new Error(errBody.error?.message || `HTTP ${retryRes.status}`);
          }
          return retryRes.json();
        }
      } catch {
        clearTokens();
        if (typeof window !== "undefined") window.location.href = "/login";
        throw new Error("Session expired");
      }
    }
    clearTokens();
    if (typeof window !== "undefined") window.location.href = "/login";
    throw new Error("Session expired");
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error?.message || `HTTP ${res.status}`);
  }

  if (res.status === 204) return undefined as T;
  return res.json();
}

export interface User {
  id: string;
  name: string | null;
  email: string;
  role: "COACH" | "CLIENT";
  emailVerified: boolean;
  createdAt: string;
}

export interface Plan {
  id: string;
  name: string;
  amount: number;
  currency: string;
  interval: "MONTH" | "YEAR";
  trialDays: number;
  active: boolean;
}

export interface Subscription {
  id: string;
  userId: string;
  planId: string;
  status: string;
  stripeSubId: string | null;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  plan: Plan | null;
}

export interface Video {
  id: string;
  programId: string;
  title: string;
  videoUrl: string;
  thumbnailUrl: string | null;
  order: number;
}

export interface NutritionPlan {
  id: string;
  programId: string;
  title: string;
  pdfUrl: string;
}

export interface Program {
  id: string;
  title: string;
  description: string | null;
  coachId: string;
  coach?: { name: string | null };
  videos: Video[];
  nutritionPlans: NutritionPlan[];
  _count?: { videos: number; nutritionPlans: number };
  createdAt: string;
}

export const api = {
  auth: {
    register: (data: { name: string; email: string; password: string; role?: string }) =>
      request<{ data: { user: User; accessToken: string; refreshToken: string } }>("/api/v1/auth/register", {
        method: "POST", body: JSON.stringify(data),
      }),
    login: (data: { email: string; password: string }) =>
      request<{ data: { user: User; accessToken: string; refreshToken: string } }>("/api/v1/auth/login", {
        method: "POST", body: JSON.stringify(data),
      }),
    me: () => request<{ data: User }>("/api/v1/auth/me"),
  },
  plans: {
    list: () => request<{ data: Plan[] }>("/api/v1/plans"),
  },
  subscriptions: {
    createCheckout: (priceId: string) =>
      request<{ data: { url: string; sessionId: string } }>("/api/v1/subscriptions/create-checkout-session", {
        method: "POST", body: JSON.stringify({ priceId }),
      }),
    portal: () => request<{ data: { url: string } }>("/api/v1/subscriptions/portal"),
    my: () => request<{ data: Subscription | null }>("/api/v1/subscriptions/my"),
  },
  programs: {
    list: () => request<{ data: Program[] }>("/api/v1/programs"),
    get: (id: string) => request<{ data: Program }>(`/api/v1/programs/${id}`),
    create: (data: { title: string; description?: string }) =>
      request<{ data: Program }>("/api/v1/programs", {
        method: "POST", body: JSON.stringify(data),
      }),
    update: (id: string, data: { title: string; description?: string }) =>
      request<{ data: Program }>(`/api/v1/programs/${id}`, {
        method: "PUT", body: JSON.stringify(data),
      }),
    delete: (id: string) => request<void>(`/api/v1/programs/${id}`, { method: "DELETE" }),
    addVideo: (programId: string, data: { title: string; videoUrl: string; thumbnailUrl?: string; order?: number }) =>
      request<{ data: Video }>(`/api/v1/programs/${programId}/videos`, {
        method: "POST", body: JSON.stringify(data),
      }),
    removeVideo: (programId: string, videoId: string) =>
      request<void>(`/api/v1/programs/${programId}/videos/${videoId}`, { method: "DELETE" }),
    addNutrition: (programId: string, data: { title: string; pdfUrl: string }) =>
      request<{ data: NutritionPlan }>(`/api/v1/programs/${programId}/nutrition`, {
        method: "POST", body: JSON.stringify(data),
      }),
    removeNutrition: (programId: string, nutritionId: string) =>
      request<void>(`/api/v1/programs/${programId}/nutrition/${nutritionId}`, { method: "DELETE" }),
    clients: () => request<{ data: any[] }>("/api/v1/programs/coach/clients"),
  },
  client: {
    programs: () =>
      request<{ data: Program[]; subscription: { status: string; currentPeriodEnd: string } | null }>(
        "/api/v1/client/programs"
      ),
    program: (id: string) => request<{ data: Program }>(`/api/v1/client/programs/${id}`),
  },
};

export { setTokens, clearTokens, getTokens };
