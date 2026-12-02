import { NextRequest, NextResponse } from 'next/server';

function prefersMarkdown(acceptHeader: string | null): boolean {
  if (!acceptHeader) return false;
  return /(^|,|\s)text\/markdown\b/i.test(acceptHeader);
}

/**
 * Per-request CSP nonce, forwarded to the app as `x-nonce` so server
 * components can stamp the scripts they author. Generated with Web Crypto,
 * which is available in the middleware runtime.
 */
function createNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes));
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const nonce = createNonce();

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-nonce', nonce);

  if (pathname === '/' && prefersMarkdown(request.headers.get('accept'))) {
    const url = request.nextUrl.clone();
    url.pathname = '/index.md';
    const response = NextResponse.rewrite(url, {
      request: { headers: requestHeaders },
    });
    response.headers.set('Vary', 'Accept');
    return response;
  }

  if (pathname === '/index.md') {
    const response = NextResponse.next({
      request: { headers: requestHeaders },
    });
    response.headers.set('Vary', 'Accept');
    return response;
  }

  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
  matcher: ['/', '/index.md'],
};
