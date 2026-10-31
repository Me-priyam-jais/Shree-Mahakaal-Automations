export type ApiMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export type ApiRequestOptions = {
  method?: ApiMethod;
  body?: unknown;
  token?: string;
  headers?: Record<string, string>;
};

export const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:3000/api";

export async function apiRequest<TResponse>(
  path: string,
  { method = "GET", body, token, headers = {} }: ApiRequestOptions = {},
): Promise<TResponse> {
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
  const options: RequestInit = {
    method,
    credentials: "include",
    headers: {
      ...headers,
    },
  };

  if (body !== undefined) {
    if (isFormData) {
      options.body = body;
    } else {
      options.headers = {
        ...options.headers,
        "Content-Type": "application/json",
      };
      options.body = JSON.stringify(body);
    }
  }

  if (token) {
    options.headers = {
      ...options.headers,
      Authorization: `Bearer ${token}`,
    };
  }

  const response = await fetch(`${API_BASE_URL}${path}`, options);
  const isJson = response.headers.get("content-type")?.includes("application/json");
  const payload = isJson ? ((await response.json()) as TResponse & { message?: string }) : null;

  if (!response.ok) {
    throw new Error(payload?.message || "Something went wrong.");
  }

  return payload as TResponse;
}
