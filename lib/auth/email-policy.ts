/**
 * Work-email policy: only company email addresses may create an account.
 *
 * Rules (checked in order):
 *  1. Must be a syntactically valid address.
 *  2. Domain must not be a personal/free mailbox provider (gmail.com, outlook.com, ...).
 *  3. Domain must not be a known disposable/temporary mailbox provider.
 *  4. Anything in ALLOWED_EMAIL_DOMAINS / ALLOWED_EMAILS (env, comma-separated)
 *     bypasses rules 2-3, as do SUPER_ADMIN_EMAILS. Use for exceptions.
 *
 * Only enforced when a NEW account is created; existing users are grandfathered.
 * This file has no server-only imports so the signup form can reuse it for UX,
 * but the server-side checks are the ones that actually enforce the rule.
 */

const PERSONAL_DOMAINS = new Set([
  // Google
  'gmail.com', 'googlemail.com',
  // Microsoft
  'outlook.com', 'hotmail.com', 'live.com', 'msn.com', 'outlook.co.uk', 'hotmail.co.uk',
  'hotmail.fr', 'hotmail.de', 'hotmail.it', 'hotmail.es', 'live.co.uk', 'live.ca',
  // Yahoo / AOL / Verizon
  'yahoo.com', 'yahoo.co.uk', 'yahoo.ca', 'yahoo.fr', 'yahoo.de', 'yahoo.es', 'yahoo.it',
  'yahoo.co.in', 'yahoo.com.au', 'yahoo.com.br', 'ymail.com', 'rocketmail.com',
  'aol.com', 'aim.com', 'verizon.net',
  // Apple
  'icloud.com', 'me.com', 'mac.com',
  // Privacy / other free providers
  'proton.me', 'protonmail.com', 'pm.me', 'tutanota.com', 'tutanota.de', 'tuta.io',
  'zoho.com', 'zohomail.com', 'mail.com', 'email.com', 'gmx.com', 'gmx.net', 'gmx.de',
  'yandex.com', 'yandex.ru', 'mail.ru', 'inbox.com', 'fastmail.com', 'hushmail.com',
  'qq.com', '163.com', '126.com', 'sina.com', 'naver.com', 'daum.net', 'rediffmail.com',
  // ISP mailboxes
  'comcast.net', 'att.net', 'sbcglobal.net', 'bellsouth.net', 'cox.net', 'charter.net',
  'earthlink.net', 'optonline.net', 'btinternet.com', 'sky.com', 'orange.fr', 'web.de',
  't-online.de', 'libero.it', 'free.fr', 'laposte.net', 'shaw.ca', 'rogers.com', 'sympatico.ca',
  // Anonymous / alias relays
  'privaterelay.appleid.com', 'duck.com', 'simplelogin.com', 'anonaddy.com',
])

const DISPOSABLE_DOMAINS = new Set([
  'mailinator.com', 'guerrillamail.com', 'guerrillamail.net', 'guerrillamailblock.com',
  'sharklasers.com', 'grr.la', '10minutemail.com', '10minutemail.net', 'tempmail.com',
  'temp-mail.org', 'temp-mail.io', 'throwawaymail.com', 'yopmail.com', 'yopmail.net',
  'trashmail.com', 'getnada.com', 'nada.email', 'maildrop.cc', 'dispostable.com',
  'fakeinbox.com', 'mintemail.com', 'mohmal.com', 'emailondeck.com', 'burnermail.io',
  'spamgourmet.com', 'tempinbox.com', 'mailnesia.com', 'moakt.com', 'tmpmail.org',
  'tmpmail.net', 'discard.email', 'mytemp.email', 'inboxkitten.com', 'tempr.email',
])

function parseList(value: string | undefined): string[] {
  return (value || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)
}

export type EmailPolicyResult =
  | { allowed: true }
  | { allowed: false; reason: 'invalid' | 'personal' | 'disposable'; message: string }

export const WORK_EMAIL_MESSAGE =
  'Please sign up with your work email address. Personal email providers (Gmail, Outlook, Yahoo, etc.) are not supported.'

export function checkWorkEmail(rawEmail: string | null | undefined): EmailPolicyResult {
  const email = (rawEmail || '').trim().toLowerCase()
  const match = email.match(/^[^\s@]+@([^\s@]+\.[^\s@]+)$/)
  if (!match) {
    return { allowed: false, reason: 'invalid', message: 'Please enter a valid email address.' }
  }
  const domain = match[1]

  // Exceptions (server-side env only; empty on the client, which is fine)
  const allowedEmails = [...parseList(process.env.ALLOWED_EMAILS), ...parseList(process.env.SUPER_ADMIN_EMAILS)]
  const allowedDomains = parseList(process.env.ALLOWED_EMAIL_DOMAINS)
  if (allowedEmails.includes(email) || allowedDomains.includes(domain)) {
    return { allowed: true }
  }

  if (PERSONAL_DOMAINS.has(domain)) {
    return { allowed: false, reason: 'personal', message: WORK_EMAIL_MESSAGE }
  }
  if (DISPOSABLE_DOMAINS.has(domain)) {
    return { allowed: false, reason: 'disposable', message: 'Temporary email addresses are not allowed. ' + WORK_EMAIL_MESSAGE }
  }
  return { allowed: true }
}
