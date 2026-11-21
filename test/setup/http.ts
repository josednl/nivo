export function getCookieHeader(setCookie: string | string[] | undefined): string {
  const cookies = Array.isArray(setCookie) ? setCookie : setCookie ? [setCookie] : [];

  return cookies.map((cookie) => cookie.split(';')[0]).join('; ');
}
