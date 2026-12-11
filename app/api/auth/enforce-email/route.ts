import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'
import { checkWorkEmail } from '@/lib/auth/email-policy'

export const dynamic = 'force-dynamic'

/**
 * Called after a client-side sign-in step (e.g. email OTP confirmation) to make sure
 * a brand-new account uses a work email. Blocked accounts are signed out.
 * Existing users (already in our DB) are grandfathered.
 */
export async function POST() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user?.email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const existing = await prisma.user.findFirst({
    where: { OR: [{ supabaseId: user.id }, { email: user.email }] },
    select: { id: true },
  })
  if (existing) return NextResponse.json({ ok: true })

  const result = checkWorkEmail(user.email)
  if (!result.allowed) {
    await supabase.auth.signOut()
    return NextResponse.json({ error: result.message }, { status: 403 })
  }
  return NextResponse.json({ ok: true })
}
