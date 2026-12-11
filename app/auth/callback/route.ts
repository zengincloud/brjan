import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { checkWorkEmail } from '@/lib/auth/email-policy'

/**
 * OAuth callback handler for Google and other OAuth providers.
 * This endpoint exchanges the auth code for a session.
 */
export async function GET(request: Request) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')
  const redirect = requestUrl.searchParams.get('redirect') || '/'
  const origin = requestUrl.origin

  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)

    if (!error) {
      // Work-email policy for NEW accounts (existing users are grandfathered)
      const { data: { user } } = await supabase.auth.getUser()
      if (user?.email) {
        const existing = await prisma.user.findFirst({
          where: { OR: [{ supabaseId: user.id }, { email: user.email }] },
          select: { id: true },
        })
        if (!existing && !checkWorkEmail(user.email).allowed) {
          await supabase.auth.signOut()
          return NextResponse.redirect(`${origin}/login?error=work_email_required`)
        }
      }
      return NextResponse.redirect(`${origin}${redirect}`)
    }
  }

  // Return the user to an error page with some instructions
  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`)
}
