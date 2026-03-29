import { NextRequest, NextResponse } from 'next/server'

// Routes accessible without login
const PUBLIC_ROUTES = [
  '/auth/login',
  '/auth/register',
  '/auth/verify-otp',
  '/auth/forgot-password',
  '/auth/reset-password',
]

// Role to allowed route prefix mapping
const ROLE_ROUTES: Record<string, string> = {
  customer: '/customer',
  admin: '/admin',
  service_professional: '/professional',
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  const access = request.cookies.get('access')?.value
  const userStr = request.cookies.get('user')?.value

  const isPublicRoute = PUBLIC_ROUTES.some(route => pathname.startsWith(route))

  // Not logged in — redirect to login except for public routes
  if (!access || !userStr) {
    if (isPublicRoute) return NextResponse.next()
    return NextResponse.redirect(new URL('/auth/login', request.url))
  }

  // Already logged in — redirect away from auth pages
  if (isPublicRoute) {
    try {
      const user = JSON.parse(userStr)
      const roleRoute = ROLE_ROUTES[user.role]
      if (roleRoute) return NextResponse.redirect(new URL(roleRoute, request.url))
    } catch {
      return NextResponse.next()
    }
  }

  // Role-based protection — prevent accessing other role's routes
  try {
    const user = JSON.parse(userStr)
    const allowedPrefix = ROLE_ROUTES[user.role]

    // If visiting a role-specific route that doesn't match their role
    const isVisitingRoleRoute = Object.values(ROLE_ROUTES).some(prefix =>
      pathname.startsWith(prefix)
    )

    if (isVisitingRoleRoute && allowedPrefix && !pathname.startsWith(allowedPrefix)) {
      // Redirect to their correct dashboard
      return NextResponse.redirect(new URL(allowedPrefix, request.url))
    }
  } catch {
    // Invalid user cookie — clear and redirect to login
    const response = NextResponse.redirect(new URL('/auth/login', request.url))
    response.cookies.delete('access')
    response.cookies.delete('refresh')
    response.cookies.delete('user')
    return response
  }

  return NextResponse.next()
}

export const config = {
  // Run middleware on all routes except static files and API routes
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api/).*)'],
}
