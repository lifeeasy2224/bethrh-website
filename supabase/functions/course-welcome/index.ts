import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2';

// course-welcome — welcome email for sign-ups from the course «صناعة رائد الأعمال» (renamed Dec 27, 2026 from «أساسيات ريادة الأعمال»)
// on learn.lifeeasy.us. Same design as Bethra's welcome email, plus the course promo code.
//
// POST  ?k=<token>   Netlify Forms outgoing webhook ("bethra-signup" form, verified
//                    submissions only, so Netlify's spam filter runs first). The token lives
//                    only in the Netlify webhook URL; this file keeps just its SHA-256.
//                    One email per address, ever (course_signups.email is unique).
// GET   ?u=<uuid>    Unsubscribe link in the email footer: marks the sign-up and adds the
//                    address to email_suppression_list.
// Approved by Moha (Dec 21, 2026): send automatically, reuse the existing welcome email.
// Dec 29, 2026 (approved by Moha): saves the influencer referral (form field "ref", from
// learn.lifeeasy.us/?ref=<name>) in course_signups.ref. Anything not a-z, 0-9, dash (max 30) → NULL.

const TOKEN_SHA256 = '2df3fb8f4734045c377f00af2ad6bcc28e013f43e1932f1722727ebbf6352075';
const CODE = 'FREE-LEARN';
const FN_URL = 'https://czreiquyyepzqfimrycl.supabase.co/functions/v1/course-welcome';
const SIGNUP_URL = 'https://bethra.co/signup';
const CHECKOUT_URL = 'https://bethra.co/checkout?plan=pro&billing=annual';
const HOURLY_CAP = 200; // safety valve against floods
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/;
const REF = /^[a-z0-9-]{1,30}$/;
const cleanRef = (v: unknown) => { const r = String(v ?? '').trim().toLowerCase(); return REF.test(r) ? r : null; };

const db = () => createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json' } });
const esc = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' } as Record<string, string>)[c]);

async function sha256(s: string) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
function same(a: string, b: string) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

// ─── Email (same layout as Bethra's welcome-email template) ──────────────────
const FONT = `'Noto Kufi Arabic','Segoe UI',Tahoma,Arial,sans-serif`;
function emailHtml(name: string, unsubUrl: string) {
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link href="https://fonts.googleapis.com/css2?family=Noto+Kufi+Arabic:wght@400;600;700&display=swap" rel="stylesheet"></head>
<body style="margin:0;padding:0;background:#F7F3EC;font-family:${FONT};" dir="rtl">
  <table width="100%" cellpadding="0" cellspacing="0" dir="rtl"><tr><td align="center" style="padding:40px 16px;">
    <table width="560" cellpadding="0" cellspacing="0" dir="rtl" style="background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 2px 16px rgba(0,0,0,0.08);">
      <tr><td style="background:linear-gradient(135deg,#0F3D24 0%,#1B6B3E 100%);padding:40px 40px 32px;text-align:center;">
        <img src="https://bethra.co/email-logo.png?v=2" alt="بذرة" width="160" style="display:block;margin:0 auto;border:0;outline:none;text-decoration:none;" />
        <div style="font-size:20px;margin-top:10px;">🚀</div>
        <div style="color:#F7F3EC;font-size:18px;font-weight:700;margin-top:6px;">تحقق. ابنِ. انطلق.</div>
      </td></tr>
      <tr><td style="padding:40px;text-align:right;">
      <h1 style="margin:0 0 8px;font-size:24px;font-weight:700;color:#0F3D24;">أهلاً ${esc(name)}! 🚀</h1>
      <p style="color:#8A8070;font-size:15px;line-height:1.9;margin:0 0 20px;">شكراً لانضمامك إلى دورة <strong>«صناعة رائد الأعمال»</strong>. هديتك من الدورة: سنة كاملة من خطة <strong>«برو»</strong> في بذرة مجاناً، لتطبّق كل وحدة على فكرتك أنت.</p>
      <div style="background:#F5EAD3;border:2px dashed #D4A653;border-radius:10px;padding:18px;text-align:center;margin:0 0 24px;">
        <div style="color:#A07830;font-size:13px;font-weight:600;">كودك المجاني</div>
        <div dir="ltr" style="font-family:Consolas,Menlo,monospace;font-size:28px;font-weight:800;color:#0F3D24;letter-spacing:2px;margin-top:6px;">${CODE}</div>
      </div>
      <table width="100%" cellpadding="0" cellspacing="0" dir="rtl" style="margin-bottom:28px;">
        <tr>
          <td style="background:#F0F5F1;border-radius:8px;padding:16px;width:48%;text-align:right;vertical-align:top;">
            <div style="font-size:20px;">✅</div>
            <div style="font-weight:600;color:#1B6B3E;font-size:14px;margin-top:6px;">١. أنشئ حسابك</div>
            <div style="color:#8A8070;font-size:13px;margin-top:4px;">سجّل في <a href="${SIGNUP_URL}" style="color:#1B6B3E;">بذرة</a>، أو ادخل بحسابك إن كان لديك حساب.</div>
          </td>
          <td width="4%"></td>
          <td style="background:#F5EAD3;border-radius:8px;padding:16px;width:48%;text-align:right;vertical-align:top;">
            <div style="font-size:20px;">🎟️</div>
            <div style="font-weight:600;color:#A07830;font-size:14px;margin-top:6px;">٢. فعّل الكود</div>
            <div style="color:#8A8070;font-size:13px;margin-top:4px;">في صفحة الاشتراك اكتب الكود في خانة «رمز الخصم» واضغط «طبّق». يصبح المبلغ صفراً.</div>
          </td>
        </tr>
      </table>
      <div style="text-align:center;margin:28px 0 8px;">
        <a href="${CHECKOUT_URL}" style="display:inline-block;background:#0F3D24;color:#F7F3EC;font-weight:700;font-size:15px;padding:14px 32px;border-radius:8px;text-decoration:none;">فعّل اشتراكك المجاني ←</a>
      </div>
      <p style="color:#8A8070;font-size:13px;text-align:center;margin:16px 0 0;">تتابع الدورة على <a href="https://learn.lifeeasy.us" style="color:#1B6B3E;">learn.lifeeasy.us</a>. لديك سؤال؟ رد على هذه الرسالة — نقرأ كل رسالة.</p>
      </td></tr>
      <tr><td style="background:#F7F3EC;padding:20px 40px;text-align:center;border-top:1px solid #E8E4DC;">
        <p style="color:#8A8070;font-size:12px;margin:0;">© ٢٠٢٦ بذرة · <a href="${unsubUrl}" style="color:#8A8070;">إلغاء الاشتراك</a></p>
      </td></tr>
    </table>
  </td></tr></table>
</body>
</html>`;
}
function emailText(name: string, unsubUrl: string) {
  return `أهلاً ${name}!\n\nشكراً لانضمامك إلى دورة «صناعة رائد الأعمال». هديتك: سنة كاملة من خطة «برو» في بذرة مجاناً.\n\nكودك: ${CODE}\n\n1. أنشئ حسابك: ${SIGNUP_URL}\n2. افتح صفحة الاشتراك، واكتب الكود في خانة «رمز الخصم» ثم «طبّق»: ${CHECKOUT_URL}\n\nالدورة: https://learn.lifeeasy.us\n\nإلغاء الاشتراك: ${unsubUrl}`;
}

function page(msg: string, status = 200) {
  return new Response(`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>بذرة</title></head><body style="margin:0;background:#F7F3EC;font-family:${FONT};display:flex;min-height:100vh;align-items:center;justify-content:center;"><div style="background:#fff;border-radius:12px;padding:32px;max-width:420px;text-align:center;color:#0F3D24;"><p style="font-size:17px;line-height:1.8;margin:0;">${msg}</p></div></body></html>`, { status, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

async function unsubscribe(token: string) {
  if (!UUID.test(token)) return page('الرابط غير صالح.', 400);
  const sb = db();
  const { data } = await sb.from('course_signups').update({ news_consent: false, unsubscribed_at: new Date().toISOString() })
    .eq('unsub_token', token).select('email').maybeSingle();
  if (!data) return page('الرابط غير صالح.', 404);
  const { data: have } = await sb.from('email_suppression_list').select('id').eq('email', data.email).maybeSingle();
  if (!have) await sb.from('email_suppression_list').insert({ email: data.email, reason: 'unsubscribed', source: 'course-welcome' });
  return page('تم إلغاء اشتراكك، ولن تصلك رسائل منا بعد الآن.');
}

Deno.serve(async (req) => {
  const url = new URL(req.url);
  if (req.method === 'GET' && url.searchParams.has('u')) return unsubscribe(url.searchParams.get('u') ?? '');
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);

  // RFC 8058 one-click unsubscribe (mail clients POST to the List-Unsubscribe URL)
  if (url.searchParams.has('u')) { await unsubscribe(url.searchParams.get('u') ?? ''); return json({ ok: true }); }

  const k = url.searchParams.get('k') ?? '';
  if (!k || !same(await sha256(k), TOKEN_SHA256)) return json({ error: 'Unauthorized' }, 401);

  const payload = await req.json().catch(() => null) as { form_name?: string; data?: Record<string, unknown> } | null;
  if (!payload || payload.form_name !== 'bethra-signup') return json({ skipped: 'not the course form' });
  const d = payload.data ?? {};
  const email = String(d.email ?? '').trim().toLowerCase().slice(0, 254);
  const name = String(d.name ?? '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, 80) || 'صديقنا';
  if (!EMAIL.test(email)) return json({ skipped: 'bad email' });
  if (String(d['bot-field'] ?? '')) return json({ skipped: 'honeypot' });

  const sb = db();
  const { data: row, error } = await sb.from('course_signups').insert({
    email, full_name: name, news_consent: String(d.consent ?? '') === 'yes', module: String(d.module ?? '').slice(0, 4) || null,
    ref: cleanRef(d.ref),
  }).select('id, unsub_token').maybeSingle();
  if (error) {
    if (error.code === '23505') return json({ skipped: 'already signed up' }); // one welcome per address
    return json({ error: error.message }, 500);
  }

  const mark = (patch: Record<string, unknown>) => sb.from('course_signups').update(patch).eq('id', row!.id);

  const { data: sup } = await sb.from('email_suppression_list').select('id').eq('email', email).maybeSingle();
  if (sup) { await mark({ welcome_status: 'suppressed' }); return json({ skipped: 'suppressed' }); }

  const hourAgo = new Date(Date.now() - 3_600_000).toISOString();
  const { count } = await sb.from('course_signups').select('id', { count: 'exact', head: true }).eq('welcome_status', 'sent').gte('welcome_sent_at', hourAgo);
  if ((count ?? 0) >= HOURLY_CAP) { await mark({ welcome_status: 'skipped', welcome_error: 'hourly cap' }); return json({ skipped: 'hourly cap' }); }

  const unsubUrl = `${FN_URL}?u=${row!.unsub_token}`;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${Deno.env.get('RESEND_API_KEY')}`, 'Content-Type': 'application/json', 'Idempotency-Key': `course-welcome-${row!.id}` },
    body: JSON.stringify({
      from: 'بذرة <info@bethra.co>',
      to: [email],
      subject: 'أهلاً بك في بذرة — هديتك من دورة صناعة رائد الأعمال',
      html: emailHtml(name, unsubUrl),
      text: emailText(name, unsubUrl),
      headers: { 'List-Unsubscribe': `<${unsubUrl}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
      tags: [{ name: 'source', value: 'course-welcome' }],
    }),
  });
  const out = await res.json().catch(() => ({}));
  if (!res.ok) {
    await mark({ welcome_status: 'failed', welcome_error: `Resend ${res.status}: ${JSON.stringify(out).slice(0, 300)}` });
    return json({ error: 'send failed' }, 502);
  }
  await mark({ welcome_status: 'sent', welcome_sent_at: new Date().toISOString(), resend_id: (out as { id?: string }).id ?? null });
  return json({ ok: true });
});
