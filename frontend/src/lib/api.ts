const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem("tap_and_save_token");
}

export function setToken(token: string) {
  window.localStorage.setItem("tap_and_save_token", token);
}

export function clearToken() {
  window.localStorage.removeItem("tap_and_save_token");
}

async function request<T>(
  path: string,
  options: RequestInit & { form?: FormData } = {}
): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    ...(options.form ? {} : { "Content-Type": "application/json" }),
    ...(options.headers as Record<string, string>),
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    body: options.form ?? options.body,
    headers,
  });

  if (!res.ok) {
    let detail = res.statusText;
    try {
      const data = await res.json();
      detail = data.detail || JSON.stringify(data);
    } catch {
      /* no body */
    }
    throw new ApiError(detail, res.status);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export interface Wallet {
  id: string;
  type: "main" | "daily" | "savings" | "emergency";
  balance: number;
}

export interface Goal {
  id: string;
  title: string;
  target_amount: number;
  target_date: string;
  strict_mode: boolean;
  threshold: number;
  completed: boolean;
  savings_wallet_id: string;
  current_balance: number;
}

export interface EmergencyRequestOut {
  id: string;
  goal_id: string;
  amount: number;
  extracted_text?: string;
  ai_analysis?: string;
  recommendation?: string;
  status: string;
  created_at: string;
}

export interface Transaction {
  id: string;
  wallet_id: string;
  amount: number;
  type: "credit" | "debit";
  description: string;
  category: string;
  created_at: string;
}

export interface TransferResult {
  status: "completed" | "blocked_requires_emergency" | "blocked_pin_required";
  message: string;
  emergency_request_id?: string;
  wallets?: Wallet[];
}

export const api = {
  async register(email: string, password: string, savings_pin: string) {
    return request<{ access_token: string; token_type: string }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password, savings_pin }),
    });
  },

  async login(email: string, password: string) {
    const form = new URLSearchParams();
    form.set("username", email);
    form.set("password", password);
    const res = await fetch(`${API_BASE}/api/auth/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form.toString(),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new ApiError(data.detail || "Invalid email or password", res.status);
    }
    return res.json() as Promise<{ access_token: string; token_type: string }>;
  },

  wallets: {
    list: () => request<Wallet[]>("/api/wallets"),
    verifyPin: (pin: string) =>
      request<{ verified: boolean }>("/api/wallets/savings/verify-pin", {
        method: "POST",
        body: JSON.stringify({ pin }),
      }),
    transfer: (payload: {
      from_wallet_type: string;
      to_wallet_type: string;
      amount: number;
      goal_id?: string;
      description?: string;
      pin?: string;
    }) =>
      request<TransferResult>("/api/wallets/transfer", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    p2pTransfer: (payload: {
      from_wallet_type: string;
      to_user_email: string;
      amount: number;
      pin?: string;
    }) =>
      request<TransferResult>("/api/wallets/p2p-transfer", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
  },

  goals: {
    list: () => request<Goal[]>("/api/goals"),
    create: (payload: {
      title: string;
      target_amount: number;
      target_date: string;
      strict_mode: boolean;
      threshold: number;
    }) =>
      request<Goal>("/api/goals", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    emergencyRequest: (goalId: string, amount: number, document: File) => {
      const form = new FormData();
      form.append("amount", String(amount));
      form.append("document", document);
      return request<EmergencyRequestOut>(`/api/goals/${goalId}/emergency-request`, {
        method: "POST",
        form,
      });
    },
    emergencyConfirm: (goalId: string, emergencyRequestId: string) =>
      request<{ status: string; message: string }>(
        `/api/goals/${goalId}/emergency-confirm?emergency_request_id=${emergencyRequestId}`,
        { method: "POST" }
      ),
  },

  transactions: {
    list: (walletType?: string) =>
      request<Transaction[]>(`/api/transactions${walletType ? `?wallet_type=${walletType}` : ""}`),
  },

  ai: {
    chat: (message: string) =>
      request<{ reply: string }>("/api/ai/chat", {
        method: "POST",
        body: JSON.stringify({ message }),
      }),
  },

  auth: {
    me: () => request<{ id: string; email: string; created_at: string }>("/api/auth/me"),
    others: () => request<string[]>("/api/auth/others"),
  },

  mcp: {
    checkBrowserUrl: (url: string) =>
      request<{ shopping_site: boolean; warning: string }>("/mcp/browser/check-url", {
        method: "POST",
        body: JSON.stringify({ url }),
      }),
    readFile: (file: File) => {
      const form = new FormData();
      form.append("file", file);
      return request<{ filename: string; content_preview: string; char_count: number }>("/mcp/files/read", {
        method: "POST",
        form,
      });
    },
    getCalendarDeadlines: () =>
      request<Array<{ goal_id: string; title: string; target_date: string; days_remaining: number; status: string }>>(
        "/mcp/calendar/deadlines"
      ),
    checkBudgetAlert: (wallet_type: string, amount: number) =>
      request<{ alert_triggered: boolean; alert_message: string }>("/mcp/notifications/budget-check", {
        method: "POST",
        body: JSON.stringify({ wallet_type, amount }),
      }),
    simulateBankingPay: (amount: number, merchant: string) =>
      request<{ status: string; message: string; transaction_id: string; remaining_balance: number }>("/mcp/banking/pay", {
        method: "POST",
        body: JSON.stringify({ amount, merchant }),
      }),
  },
};
