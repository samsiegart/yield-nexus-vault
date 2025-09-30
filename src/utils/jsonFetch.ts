export default async function jsonFetch(
  input: RequestInfo | URL,
  init?: RequestInit,
) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), 15_000);
  try {
    const res = await fetch(input, {
      ...init,
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
    });
    const data = await res.json().catch(() => ({}));
    //eslint-disable-next-line
    return { res, data } as { res: Response; data: any };
  } finally {
    clearTimeout(id);
  }
}
