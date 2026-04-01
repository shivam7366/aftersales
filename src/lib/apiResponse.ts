/**
 * Normalizes list responses from the API:
 * - DRF page-number pagination: { count, next, previous, results }
 * - Custom wrapper: { data: T[] }
 * - Unpaginated array (e.g. documents list)
 */
export function listFromResponse<T>(res: { data: unknown }): T[] {
  const d = res.data as Record<string, unknown> | unknown[] | null | undefined;
  if (!d) return [];
  if (Array.isArray(d)) return d as T[];
  if (typeof d === "object" && Array.isArray((d as { results?: unknown }).results)) {
    return (d as { results: T[] }).results;
  }
  if (typeof d === "object" && Array.isArray((d as { data?: unknown }).data)) {
    return (d as { data: T[] }).data;
  }
  return [];
}

/**
 * Detail: DRF ModelViewSet.retrieve returns the object at the JSON root.
 * Some endpoints wrap as { data: T }.
 */
export function detailFromResponse<T>(res: { data: unknown }): T | null {
  const d = res.data as Record<string, unknown> | null | undefined;
  if (!d || typeof d !== "object") return null;
  if ("uuid" in d) return d as T;
  const inner = d.data;
  if (inner && typeof inner === "object" && "uuid" in (inner as object)) {
    return inner as T;
  }
  return null;
}

/** Document list returns a raw array from the nested documents viewset. */
export function documentsFromResponse(res: { data: unknown }): unknown[] {
  const d = res.data;
  if (Array.isArray(d)) return d;
  return listFromResponse(res);
}

/** API base without trailing /api — for resolving relative media URLs. */
export function apiMediaOrigin(): string {
  const base = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";
  return base.replace(/\/api\/?$/, "") || "http://localhost:8000";
}

export function resolveFileUrl(file: string | null | undefined): string {
  if (!file) return "";
  if (file.startsWith("http://") || file.startsWith("https://")) return file;
  if (file.startsWith("/")) return `${apiMediaOrigin()}${file}`;
  return `${apiMediaOrigin()}/${file}`;
}
