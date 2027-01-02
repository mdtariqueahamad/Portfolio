/* ============================================
   VERCEL SERVERLESS FUNCTION — /api/contact
   Node.js 18+ (built-in fetch, zero dependencies)

   Supported Vercel Environment Variables:
   - RESEND_API_KEY      (Email via Resend → mdtariqbist@gmail.com)
   - RESEND_FROM_EMAIL   (Optional; defaults to onboarding@resend.dev)
   - CONTACT_TO_EMAIL    (Optional; defaults to mdtariqbist@gmail.com)
   - CALLMEBOT_API_KEY   (Optional; WhatsApp push via CallMeBot)
   - CALLMEBOT_PHONE     (Optional; e.g. 9198XXXXXXXX — digits only)

   If only RESEND_API_KEY is set (no WhatsApp vars), WhatsApp is skipped cleanly.
   ============================================ */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DEFAULT_RECIPIENT = 'mdtariqbist@gmail.com';
const DEFAULT_FROM = 'Portfolio Contact <onboarding@resend.dev>';
const MAX_BODY_CHARS = 12000;
const FETCH_TIMEOUT_MS = 8000;

function escapeHtml(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function cleanHeader(str) {
    return String(str).replace(/[\r\n]+/g, ' ').trim();
}

async function fetchWithTimeout(url, options) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
        return await fetch(url, { ...options, signal: controller.signal });
    } finally {
        clearTimeout(timer);
    }
}

async function sendViaResend({ name, email, message }) {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) return null;

    const to = process.env.CONTACT_TO_EMAIL || DEFAULT_RECIPIENT;
    const from = process.env.RESEND_FROM_EMAIL || DEFAULT_FROM;
    const safeName = cleanHeader(name);
    const safeEmail = cleanHeader(email);

    const html = `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; line-height: 1.6; color: #111;">
            <h2 style="margin: 0 0 12px;">New Portfolio Message</h2>
            <p style="margin: 4px 0;"><strong>Name:</strong> ${escapeHtml(safeName)}</p>
            <p style="margin: 4px 0;"><strong>Email:</strong> ${escapeHtml(safeEmail)}</p>
            <hr style="border: none; border-top: 1px solid #e5e5e5; margin: 16px 0;" />
            <p style="white-space: pre-wrap; margin: 0;">${escapeHtml(message)}</p>
        </div>
    `;

    const res = await fetchWithTimeout('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            from,
            to: [to],
            reply_to: safeEmail,
            subject: `Portfolio Inquiry from ${safeName}`,
            text: `Name: ${safeName}\nEmail: ${safeEmail}\n\n${message}`,
            html
        })
    });

    if (!res.ok) {
        console.error('Resend error status:', res.status);
        throw new Error('Email delivery failed');
    }
    return 'email';
}

async function sendViaCallMeBot({ name, email, message }) {
    const apiKey = process.env.CALLMEBOT_API_KEY;
    const phone = process.env.CALLMEBOT_PHONE;
    if (!apiKey || !phone) return null;

    const text = `New Portfolio Message\n\nFrom: ${name}\nEmail: ${email}\n\n${message}`;
    const url =
        `https://api.callmebot.com/whatsapp.php` +
        `?phone=${encodeURIComponent(phone)}` +
        `&text=${encodeURIComponent(text)}` +
        `&apikey=${encodeURIComponent(apiKey)}`;

    const res = await fetchWithTimeout(url, { method: 'GET' });
    if (!res.ok) {
        console.error('CallMeBot error status:', res.status);
        throw new Error('WhatsApp delivery failed');
    }
    return 'whatsapp';
}

module.exports = async function handler(req, res) {
    if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST');
        return res.status(405).json({ ok: false, error: 'Method not allowed' });
    }

    let body = req.body;
    if (typeof body === 'string') {
        if (body.length > MAX_BODY_CHARS) {
            return res.status(413).json({ ok: false, error: 'Request body too large.' });
        }
        try {
            body = JSON.parse(body);
        } catch {
            return res.status(400).json({ ok: false, error: 'Invalid JSON body.' });
        }
    }
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return res.status(400).json({ ok: false, error: 'Invalid request payload.' });
    }

    // Silent honeypot success for simple spam bots
    if (typeof body._honey === 'string' && body._honey.trim().length > 0) {
        return res.status(200).json({ ok: true });
    }

    const name = cleanHeader(typeof body.name === 'string' ? body.name : '');
    const email = cleanHeader(typeof body.email === 'string' ? body.email : '');
    const message = typeof body.message === 'string' ? body.message.trim() : '';

    if (name.length < 2 || name.length > 100) {
        return res.status(400).json({ ok: false, error: 'Please enter a valid name.' });
    }
    if (!EMAIL_RE.test(email) || email.length > 160) {
        return res.status(400).json({ ok: false, error: 'Please enter a valid email address.' });
    }
    if (message.length < 10 || message.length > 3000) {
        return res.status(400).json({ ok: false, error: 'Please enter a message between 10 and 3000 characters.' });
    }

    const hasEmail = Boolean(process.env.RESEND_API_KEY);
    const hasWhatsApp = Boolean(process.env.CALLMEBOT_API_KEY && process.env.CALLMEBOT_PHONE);

    if (!hasEmail && !hasWhatsApp) {
        return res.status(503).json({
            ok: false,
            error: 'Contact service is not configured yet.'
        });
    }

    const tasks = [];
    if (hasEmail) tasks.push(sendViaResend({ name, email, message }));
    if (hasWhatsApp) tasks.push(sendViaCallMeBot({ name, email, message }));

    const results = await Promise.allSettled(tasks);
    const delivered = results
        .filter((r) => r.status === 'fulfilled' && r.value)
        .map((r) => r.value);

    if (delivered.length === 0) {
        return res.status(502).json({
            ok: false,
            error: 'Could not deliver your message right now. Please email directly.'
        });
    }

    return res.status(200).json({ ok: true, delivered });
};
