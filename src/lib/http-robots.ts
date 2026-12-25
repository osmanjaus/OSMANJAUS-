/** Keep missing pages out of search indexes while preserving the real 404 response. */
export function withNoindexHeaderOn404(response: Response): Response {
  if (response.status !== 404) return response;

  const headers = new Headers(response.headers);
  headers.set("X-Robots-Tag", "noindex, follow");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
