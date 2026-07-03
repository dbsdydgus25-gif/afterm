// 에프텀 — 서비스 일시 중단 중
// 어드민/API 외 모든 경로를 랜딩(서비스 중단 안내)으로 리다이렉트

import { type NextRequest, NextResponse } from 'next/server'

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // 어드민, API, 정적, 인증콜백, 법적고지 페이지는 통과
  if (
    pathname.startsWith('/admin') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/auth') ||
    pathname === '/privacy' ||
    pathname === '/terms' ||
    pathname === '/business-info'
  ) {
    return NextResponse.next({ request: { headers: request.headers } })
  }

  // 랜딩(/)은 통과
  if (pathname === '/') {
    return NextResponse.next({ request: { headers: request.headers } })
  }

  // 그 외 모든 경로 → 랜딩으로 리다이렉트
  return NextResponse.redirect(new URL('/', request.url))
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|opengraph-image|robots.txt|sitemap.xml).*)'],
}
