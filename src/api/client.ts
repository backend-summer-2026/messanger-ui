const API_URL = import.meta.env.VITE_API_URL as string;

// Backend media yo'llarini nisbiy qaytaradi ("media/x.jpg", "static/avatar.webp"),
// shuning uchun to'liq URL'ni shu yerda yasaymiz — localhost ham, ngrok ham ishlaydi.
const MEDIA_BASE = API_URL.replace(/\/api\/?$/, "");

export const DEFAULT_AVATAR_URL = `${MEDIA_BASE}/static/avatar.webp`;

export function mediaUrl(path?: string | null): string | null {
  if (!path) return null;
  if (/^https?:\/\//.test(path)) return path;
  return `${MEDIA_BASE}/${path.replace(/^\//, "")}`;
}

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

type RequestOptions = {
  method?: "GET" | "POST";
  body?: unknown;
  auth?: boolean;
};

export async function apiRequest<T>(
  path: string,
  { method = "GET", body, auth = false }: RequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = {
    "ngrok-skip-browser-warning": "true",
  };

  const isFormData = body instanceof FormData;

  // FormData'da Content-Type'ni qo'lda qo'yib bo'lmaydi — brauzer uni
  // multipart boundary bilan birga o'zi qo'yishi kerak.
  if (body !== undefined && !isFormData) {
    headers["Content-Type"] = "application/json";
  }

  if (auth) {
    const token = localStorage.getItem("token");
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
  }

  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: isFormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    let detail = response.statusText;
    try {
      const data = await response.json();
      if (Array.isArray(data.detail)) {
        detail = data.detail.map((e: { msg: string }) => e.msg).join(", ");
      } else if (typeof data.detail === "string") {
        detail = data.detail;
      }
    } catch {
      // response body is not JSON, fall back to statusText
    }
    throw new ApiError(response.status, detail);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}
