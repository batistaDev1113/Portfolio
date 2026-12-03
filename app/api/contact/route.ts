import { emailColors, emailGradients } from '../../../lib/colors';

// Visitor input is interpolated into the notification email's HTML, so every
// field is escaped before it is used. Without this, a submission containing
// markup can inject content (links, tracking pixels, a rewritten reply button)
// into a message that arrives from a trusted sender.
const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, (c) => HTML_ESCAPES[c]);
}

// Strips CR/LF so a crafted value cannot add SMTP headers or break the
// subject line.
function singleLine(value: unknown): string {
  return String(value ?? '')
    .replace(/[\r\n]+/g, ' ')
    .trim();
}

const MAX_NAME = 100;
const MIN_NAME = 2;
const MAX_EMAIL = 254;
const MAX_MESSAGE = 5_000;
const MIN_MESSAGE = 10;
const EMAIL_RE =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/;

function badRequest(error: string): Response {
  return new Response(JSON.stringify({ error }), {
    status: 400,
    headers: { 'Content-Type': 'application/json' },
  });
}

// Same best-effort shape as the chat route: per-instance, resets on cold
// start. Enough to stop a single caller from draining the Mailjet quota.
const CONTACT_WINDOW_MS = 60 * 60_000;
const CONTACT_MAX_PER_WINDOW = 5;
const contactHits = new Map<string, { count: number; ts: number }>();

function checkContactRateLimit(ip: string): boolean {
  const now = Date.now();
  if (contactHits.size > 5_000) {
    for (const [key, hit] of contactHits) {
      if (now - hit.ts > CONTACT_WINDOW_MS) contactHits.delete(key);
    }
  }
  const hit = contactHits.get(ip);
  if (!hit || now - hit.ts > CONTACT_WINDOW_MS) {
    contactHits.set(ip, { count: 1, ts: now });
    return true;
  }
  hit.count += 1;
  return hit.count <= CONTACT_MAX_PER_WINDOW;
}

export const POST = async (req: Request) => {
  try {
    const ip =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    if (!checkContactRateLimit(ip)) {
      return new Response(
        JSON.stringify({
          error: 'Too many messages. Please try again later.',
        }),
        { status: 429, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Check if Mailjet API keys are configured
    if (!process.env.MAILJET_API_KEY || !process.env.MAILJET_SECRET_KEY) {
      console.error('MAILJET_API_KEY or MAILJET_SECRET_KEY is not configured');
      return new Response(
        JSON.stringify({ error: 'Email service not configured' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // A malformed or non-object JSON body is a client error, not a server
    // fault. Without this guard req.json() throws and the outer catch turns
    // it into a 500, which misreports the failure and pollutes the logs.
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return badRequest('Malformed request body');
    }

    if (typeof body !== 'object' || body === null) {
      return badRequest('Malformed request body');
    }

    const fields = body as Record<string, unknown>;

    // Validate required fields
    if (!fields.full_name || !fields.email || !fields.textarea) {
      return badRequest('Missing required fields');
    }

    const fullName = singleLine(fields.full_name);
    const email = singleLine(fields.email);
    const message = String(fields.textarea);

    if (!fullName || !email || !message.trim()) {
      return badRequest('Missing required fields');
    }

    // Length is rejected rather than silently sliced. Truncating a name or a
    // message and returning 200 loses the visitor's text with no signal to
    // them, and the client now enforces the same bounds so this branch is
    // only reachable by a client that bypasses the form.
    if (fullName.length > MAX_NAME) {
      return badRequest(`Name cannot exceed ${MAX_NAME} characters`);
    }

    if (fullName.length < MIN_NAME) {
      return badRequest(`Name must be at least ${MIN_NAME} characters`);
    }

    if (email.length > MAX_EMAIL) {
      return badRequest('Email address is too long');
    }

    if (!EMAIL_RE.test(email)) {
      return badRequest('Please enter a valid email address');
    }

    if (message.length > MAX_MESSAGE) {
      return badRequest(`Message cannot exceed ${MAX_MESSAGE} characters`);
    }

    if (message.trim().length < MIN_MESSAGE) {
      return badRequest(`Message must be at least ${MIN_MESSAGE} characters`);
    }

    // Escaped copies for the HTML body; raw values are kept only for the
    // plain-text part and the reply address.
    const safeName = escapeHtml(fullName);
    const safeEmail = escapeHtml(email);
    const safeMessage = escapeHtml(message);

    const htmlContent = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>New Contact Message</title>
    </head>
    <body style="margin: 0; padding: 0; background: ${emailGradients.brand}; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;"> 
      <div style="max-width: 650px; margin: 0 auto; padding: 40px 20px;">
        
        <!-- Header Section -->
        <div style="text-align: center; margin-bottom: 40px;">
          <div style="background: ${emailGradients.brand}; display: inline-block; padding: 20px 40px; border-radius: 50px; box-shadow: 0 10px 30px ${emailColors.shadowStrong};">
            <h1 style="color: white; margin: 0; font-size: 24px; font-weight: 600; letter-spacing: 1px;">
              📩 New Portfolio Message
            </h1>
          </div>
        </div>

        <!-- Main Content Card -->
        <div style="background: white; border-radius: 20px; padding: 40px; box-shadow: 0 20px 60px ${emailColors.shadowSoft}; position: relative; overflow: hidden;">
          
          <!-- Decorative gradient bar -->
          <div style="position: absolute; top: 0; left: 0; right: 0; height: 6px; background: ${emailGradients.brandAccent};"></div>
          
          <!-- Message Header -->
          <div style="text-align: center; margin-bottom: 35px;">
            <h2 style="color: ${emailColors.heading}; margin: 0; font-size: 28px; font-weight: 700; background: ${emailGradients.brand}; -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text;">
              You have a new message!
            </h2>
            <p style="color: ${emailColors.muted}; margin: 10px 0 0 0; font-size: 16px;">
              Someone reached out through your portfolio contact form
            </p>
          </div>

          <!-- Contact Information -->
          <div style="margin-bottom: 35px;">
            <div style="display: flex; align-items: center; margin-bottom: 20px; padding: 20px; background: ${emailGradients.field}; border-radius: 15px; border-left: 5px solid ${emailColors.gradientPrimary};">
              <div style="background: ${emailGradients.brand}; color: white; width: 50px; height: 50px; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin-right: 20px; font-size: 20px; font-weight: bold;">
                👤
              </div>
              <div>
                <p style="margin: 0 0 5px 0; color: ${emailColors.label}; font-size: 14px; font-weight: 600; text-transform: uppercase; letter-spacing: 1px;">From</p>
                <p style="margin: 0; color: ${emailColors.heading}; font-size: 18px; font-weight: 600;">${safeName}</p>
              </div>
            </div>

            <div style="display: flex; align-items: center; margin-bottom: 20px; padding: 20px; background: ${emailGradients.field}; border-radius: 15px; border-left: 5px solid ${emailColors.gradientSecondary};">
              <div style="background: ${emailGradients.avatarSecondary}; color: white; width: 50px; height: 50px; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin-right: 20px; font-size: 20px; font-weight: bold;">
                📧
              </div>
              <div>
                <p style="margin: 0 0 5px 0; color: ${emailColors.label}; font-size: 14px; font-weight: 600; text-transform: uppercase; letter-spacing: 1px;">Email</p>
                <p style="margin: 0; color: ${emailColors.heading}; font-size: 18px; font-weight: 600;">${safeEmail}</p>
              </div>
            </div>
          </div>

          <!-- Message Content -->
          <div style="margin-bottom: 30px;">
            <h3 style="color: ${emailColors.heading}; margin: 0 0 20px 0; font-size: 20px; font-weight: 600; display: flex; align-items: center;">
              <span style="background: ${emailGradients.brand}; color: white; width: 40px; height: 40px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; margin-right: 15px; font-size: 16px;">💬</span>
              Message
            </h3>
            <div style="background: ${emailGradients.message}; padding: 25px; border-radius: 15px; border: 2px solid ${emailColors.messageBackgroundEnd}; position: relative;">
              <div style="position: absolute; top: -2px; left: -2px; right: -2px; bottom: -2px; background: ${emailGradients.brandAccentCorner}; border-radius: 15px; z-index: -1; opacity: 0.1;"></div>
              <p style="color: ${emailColors.heading}; margin: 0; font-size: 16px; line-height: 1.6; white-space: pre-wrap;">${safeMessage}</p>
            </div>
          </div>

          <!-- Call to Action -->
          <div style="text-align: center; padding: 30px 0; border-top: 1px solid ${emailColors.messageBackgroundEnd};">
            <a href="mailto:${safeEmail}" style="display: inline-block; background: ${emailGradients.brand}; color: white; text-decoration: none; padding: 15px 30px; border-radius: 50px; font-size: 16px; font-weight: 600; box-shadow: 0 10px 25px ${emailColors.ctaGlow}; transition: all 0.3s ease;">
              📨 Reply to ${safeName}
            </a>
          </div>

          <!-- Footer -->
          <div style="text-align: center; margin-top: 30px; padding-top: 25px; border-top: 1px solid ${emailColors.messageBackgroundEnd};">
            <p style="color: ${emailColors.muted}; margin: 0; font-size: 14px;">
              This message was sent through your portfolio contact form<br>
              <span style="font-size: 12px; color: ${emailColors.footer};">Received on ${new Date().toLocaleDateString(
                'en-US',
                {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                }
              )}</span>
            </p>
          </div>
        </div>

        <!-- Bottom spacing -->
        <div style="height: 40px;"></div>
      </div>
    </body>
    </html>`;

    // Mailjet API configuration
    const mailjetData = {
      Messages: [
        {
          From: {
            Email: 'yuniorbatista1113@gmail.com',
            Name: 'Portfolio Contact Form',
          },
          To: [
            {
              Email: 'yuniorbatista1113@gmail.com',
              Name: 'Yunior Batista',
            },
          ],
          Subject: `Portfolio Contact: Message from ${fullName}`,
          TextPart: `New message from: ${fullName} (${email})\n\nMessage:\n${message}`,
          HTMLPart: htmlContent,
        },
      ],
    };

    // Send email using Mailjet API
    const mailjetResponse = await fetch('https://api.mailjet.com/v3.1/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${Buffer.from(`${process.env.MAILJET_API_KEY}:${process.env.MAILJET_SECRET_KEY}`).toString('base64')}`,
      },
      body: JSON.stringify(mailjetData),
    });

    if (!mailjetResponse.ok) {
      const errorData = await mailjetResponse.json();
      console.error('Mailjet API error:', mailjetResponse.status, errorData);
      throw new Error(`Mailjet API error: ${mailjetResponse.status}`);
    }

    const result = await mailjetResponse.json();
    console.log(
      'Email sent successfully via Mailjet:',
      result?.Messages?.[0]?.Status ?? 'unknown'
    );
    return new Response(
      JSON.stringify({ message: 'Email sent successfully' }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  } catch (error: unknown) {
    console.error('Contact form error:', error);

    // Internal detail stays in the server log; the client gets a generic
    // message so provider errors and stack details are not disclosed.
    return new Response(JSON.stringify({ error: 'Failed to send email' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
