/**
 * 防御式访问工具：所有来自 mihomo API 的对象字段读取都应通过这些函数，
 * 避免因内核版本差异、字段缺失导致运行时报错。
 */

export function num(v: unknown, fallback = 0): number {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string') {
    const n = Number(v)
    if (Number.isFinite(n)) return n
  }
  return fallback
}

export function str(v: unknown, fallback = ''): string {
  if (typeof v === 'string') return v
  if (typeof v === 'number' || typeof v === 'boolean') return String(v)
  return fallback
}

export function bool(v: unknown, fallback = false): boolean {
  if (typeof v === 'boolean') return v
  return fallback
}

export function arr<T = unknown>(v: unknown): T[] {
  return Array.isArray(v) ? (v as T[]) : []
}

export function obj<T extends object = Record<string, unknown>>(v: unknown): T {
  if (v && typeof v === 'object' && !Array.isArray(v)) return v as T
  return {} as T
}

/** 安全地从 unknown 读取深层字段，避免抛错 */
export function pick<T = unknown>(source: unknown, path: (string | number)[], fallback: T): T {
  let cur: unknown = source
  for (const key of path) {
    if (cur == null || typeof cur !== 'object') return fallback
    cur = (cur as Record<string | number, unknown>)[key]
  }
  return cur === undefined || cur === null ? fallback : (cur as T)
}
