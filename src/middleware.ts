import { NextRequest, NextResponse } from 'next/server'

const BLOCKED_PATHS = ['/apply', '/home', '/dashboard', '/onboarding', '/signup', '/login', '/refund', '/guide', '/about']

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl

  // 어드민, API, 정적 파일은 통과
  if (
    pathname.startsWith('/admin') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/_next') ||
    pathname.startsWith('/auth') ||
    pathname === '/privacy' ||
    pathname === '/terms' ||
    pathname === '/business-info'
  ) {
    return NextResponse.next()
  }

  const isBlocked = BLOCKED_PATHS.some(p => pathname === p || pathname.startsWith(p + '/'))
  if (isBlocked) {
    return NextResponse.redirect(new URL('/', req.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|opengraph-image|robots.txt|sitemap.xml).*)'],
}
