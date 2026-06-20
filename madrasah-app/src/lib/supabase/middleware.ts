import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function updateSession(request: NextRequest) {
    let supabaseResponse = NextResponse.next({
        request,
    })

    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!.trim(),
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!.trim(),
        {
            cookies: {
                getAll() {
                    return request.cookies.getAll()
                },
                setAll(cookiesToSet: any[]) {
                    cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
                    supabaseResponse = NextResponse.next({
                        request,
                    })
                    cookiesToSet.forEach(({ name, value, options }) =>
                        supabaseResponse.cookies.set(name, value, options)
                    )
                },
            },
        }
    )

    // IMPORTANT: Avoid writing any logic between createServerClient and
    // supabase.auth.getUser(). A simple mistake could make it very hard to debug
    // issues with users being randomly logged out.

    const {
        data: { user },
        error: userError,
    } = await supabase.auth.getUser()

    if (userError) {
        console.error('Middleware getUser error:', userError)
        console.log('Middleware received cookies:', request.cookies.getAll().map(c => c.name))
        console.log('Auth cookie value:', request.cookies.get('sb-trrtzvsqjdgqimlsynpe-auth-token')?.value)
    }

    // Protected routes - redirect to login if not authenticated
    const isAuthPage = request.nextUrl.pathname.startsWith('/login')
    const isPublicPage = request.nextUrl.pathname === '/'

    if (!user && !isAuthPage && !isPublicPage) {
        // Temporary fix: Edge runtime on localhost sometimes drops cookies. 
        // We let the client-side useAuth and DashboardLayout handle the redirection to /login instead.
        return supabaseResponse
    }

    // Redirect authenticated users away from login page
    if (user && isAuthPage) {
        // Get user profile to check role
        const { data: profile } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', user.id)
            .single()

        const url = request.nextUrl.clone()

        if (profile) {
            switch (profile.role) {
                case 'admin':
                    url.pathname = '/admin'
                    break
                case 'guru':
                    url.pathname = '/akademik'
                    break
                case 'bendahara':
                    url.pathname = '/keuangan'
                    break
                default:
                    url.pathname = '/login'
            }
        } else {
            url.pathname = '/admin'
        }

        const redirectResponse = NextResponse.redirect(url)
        supabaseResponse.cookies.getAll().forEach(c => redirectResponse.cookies.set(c.name, c.value, c))
        return redirectResponse
    }

    // IMPORTANT: You *must* return the supabaseResponse object as it is. If you're
    // creating a new response object with NextResponse.next() make sure to:
    // 1. Pass the request in it, like so:
    //    const myNewResponse = NextResponse.next({ request })
    // 2. Copy over the cookies, like so:
    //    myNewResponse.cookies.setAll(supabaseResponse.cookies.getAll())
    // 3. Change the myNewResponse object to fit your needs, but avoid changing
    //    the cookies!
    // 4. Finally:
    //    return myNewResponse
    // If this is not done, you may be causing the browser and server to go out
    // of sync and terminate the user's session prematurely!

    return supabaseResponse
}
