import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { createClient } from '@supabase/supabase-js';
import { sendEmail } from './_lib/email.js';
import { buildTicketConfirmationEmail } from './_lib/ticketEmailTemplate.js';
import { generateTicketPdfBuffer, type ServerTicketPassTable } from './_lib/ticketPdf.js';

interface VercelRequest extends IncomingMessage {
  body?: unknown;
}

interface VercelResponse extends ServerResponse {
  status: (code: number) => VercelResponse;
  json: (data: unknown) => void;
}

interface VerifiedRow {
  id: number;
  name: string;
  email: string;
  mobile: string;
  college: string;
  ticket_id: number;
  utr_number: string;
  email_sent: boolean;
  email_sent_at: string | null;
  resend_email_id: string | null;
  email_error: string | null;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VIP_UTR_CODES = new Set([
  '0XS4K-91AF',
  '0XV9M-42KP',
  '0XE7R-63QT',
  '0XN2L-85WX',
  '0XK4P-78MZ',
  '0XT8B-39JY',
]);

function parseBody(rawBody: unknown): Record<string, unknown> {
  if (!rawBody) return {};
  if (typeof rawBody === 'string') {
    try {
      return JSON.parse(rawBody) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  if (typeof rawBody === 'object') {
    return rawBody as Record<string, unknown>;
  }
  return {};
}

function resolvePassTableServer(ticketId: number, ticketName?: string): ServerTicketPassTable | null {
  const lower = (ticketName || '').toLowerCase();
  if (lower.includes('early')) return 'early_birds';
  if (lower.includes('all')) return 'all_access';
  if (lower.includes('buy 4') || lower.includes('4 get 1')) return 'buy_four_get_one';
  if (lower.includes('couple')) return 'couple';
  if (lower.includes('day 1')) return 'day_1';
  if (lower.includes('day 2')) return 'day_2';
  if (lower.includes('day 3')) return 'day_3';

  switch (Number(ticketId)) {
    case 1:
      return 'all_access';
    case 2:
      return 'day_1';
    case 3:
      return 'day_2';
    case 4:
      return 'day_3';
    case 5:
      return 'couple';
    case 6:
      return 'buy_four_get_one';
    case 7:
      return 'early_birds';
    default:
      return null;
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ success: false, error: 'Method not allowed. Use POST.' });
  }

  const supabaseUrl = process.env.VITE_SUPABASE_URL?.trim();
  const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY?.trim();
  if (!supabaseUrl || !supabaseAnonKey) {
    return res.status(500).json({
      success: false,
      error: 'Supabase environment variables are not configured on the server.',
    });
  }

  // 1. Extract & verify authenticated admin's Supabase JWT using anon key + RLS
  const authHeader = req.headers.authorization || '';
  const bearerMatch = authHeader.match(/^Bearer\s+(.+)$/i);
  const jwt = bearerMatch?.[1]?.trim();
  if (!jwt) {
    return res.status(401).json({
      success: false,
      error: 'Unauthorized: missing admin Bearer token.',
    });
  }

  const userSupabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      headers: {
        Authorization: `Bearer ${jwt}`,
      },
    },
  });

  const { data: authData, error: authError } = await userSupabase.auth.getUser(jwt);
  if (authError || !authData?.user) {
    return res.status(401).json({
      success: false,
      error: 'Unauthorized: invalid or expired admin session.',
    });
  }

  // Verify RBAC role from `user_roles` & `roles` (Role 1 or Role 2 required to send tickets)
  const { data: userRoleRow, error: userRoleErr } = await userSupabase
    .from('user_roles')
    .select('role_id')
    .eq('user_id', authData.user.id)
    .maybeSingle();

  if (userRoleErr) {
    return res.status(403).json({
      success: false,
      error: `Forbidden: could not verify RBAC role (${userRoleErr.message}).`,
    });
  }

  const assignedRoleId = Number(userRoleRow?.role_id);
  if (assignedRoleId !== 1 && assignedRoleId !== 2) {
    return res.status(403).json({
      success: false,
      error: 'Forbidden: your assigned role does not have admin permission to send tickets (Role 1 or 2 required).',
    });
  }

  // 2. Validate request body (supports single `verifiedId` or VIP-only `verifiedIds` bundle)
  const body = parseBody(req.body);
  const isResend = body.resend === true;
  const rawIds = Array.isArray(body.verifiedIds) ? body.verifiedIds : [body.verifiedId];
  const requestedIds = Array.from(
    new Set(rawIds.map((v) => Number(v)).filter((n) => Number.isInteger(n) && n > 0))
  );

  if (requestedIds.length === 0 || requestedIds.length !== rawIds.length) {
    return res.status(400).json({
      success: false,
      error: 'Please provide valid positive integer "verifiedId" or "verifiedIds".',
    });
  }

  const isBundle = requestedIds.length > 1;

  // 3. Atomic backend duplicate-send & concurrency lock using RLS-enforced admin client
  const lockMarker = `sending:${Date.now()}:${crypto.randomUUID()}`;
  let lockQuery = userSupabase
    .from('verified')
    .update({ email_error: lockMarker })
    .in('id', requestedIds)
    .or('email_error.is.null,email_error.not.like.sending:%');

  if (!isResend) {
    lockQuery = lockQuery.eq('email_sent', false);
  }

  const { data: lockedRowsRaw, error: lockError } = await lockQuery.select(
    'id, name, email, mobile, college, ticket_id, utr_number, email_sent, email_sent_at, resend_email_id, email_error'
  );

  if (lockError) {
    const isPermDenied =
      lockError.code === '42501' || /permission denied|row-level security/i.test(lockError.message);
    return res.status(isPermDenied ? 403 : 500).json({
      success: false,
      error: isPermDenied
        ? 'Forbidden: your account does not have permission to send verified tickets.'
        : `Database error: ${lockError.message}`,
    });
  }

  const lockedRows = (lockedRowsRaw || []) as VerifiedRow[];

  if (lockedRows.length !== requestedIds.length) {
    // Release any partial locks acquired before failing
    if (lockedRows.length > 0) {
      await userSupabase
        .from('verified')
        .update({ email_error: null })
        .in(
          'id',
          lockedRows.map((r) => r.id)
        )
        .eq('email_error', lockMarker);
    }

    const { data: existingRows, error: lookupErr } = await userSupabase
      .from('verified')
      .select('id, email_sent, email_error')
      .in('id', requestedIds);

    if (lookupErr) {
      return res.status(403).json({
        success: false,
        error: `Forbidden or inaccessible registration: ${lookupErr.message}`,
      });
    }

    if (!existingRows || existingRows.length < requestedIds.length) {
      return res.status(404).json({
        success: false,
        error: 'Approved registration not found in verified table.',
      });
    }

    if (
      existingRows.some(
        (r) => typeof r.email_error === 'string' && r.email_error.startsWith('sending:')
      )
    ) {
      return res.status(409).json({
        success: false,
        error: 'This ticket email is already being sent. Please wait a moment.',
      });
    }

    if (existingRows.some((r) => r.email_sent) && !isResend) {
      return res.status(409).json({
        success: false,
        error: 'Ticket email has already been sent. Use Resend Ticket to send again.',
      });
    }

    return res.status(409).json({
      success: false,
      error: 'Could not acquire send lock for this ticket.',
    });
  }

  const lockedIds = lockedRows.map((r) => r.id);

  const releaseLockWithError = async (message: string | null) => {
    await userSupabase
      .from('verified')
      .update({ email_error: message })
      .in('id', lockedIds)
      .eq('email_error', lockMarker);
  };

  try {
    // Enforce VIP-only & same-email rule for multi-ticket bundles
    if (isBundle) {
      const allVip = lockedRows.every((r) =>
        VIP_UTR_CODES.has((r.utr_number || '').trim().toUpperCase())
      );
      if (!allVip) {
        const msg = 'Bundled multi-ticket emails are only permitted for VIP UTR codes.';
        await releaseLockWithError(msg);
        return res.status(400).json({ success: false, error: msg });
      }
      const uniqueEmails = new Set(lockedRows.map((r) => (r.email || '').trim().toLowerCase()));
      if (uniqueEmails.size !== 1) {
        const msg = 'All bundled tickets must share the exact same recipient email address.';
        await releaseLockWithError(msg);
        return res.status(400).json({ success: false, error: msg });
      }
    }

    const primaryRecord = lockedRows[0];

    // 4. Validate recipient email stored on the verified registration
    const recipientEmail = (primaryRecord.email || '').trim();
    if (!recipientEmail || !EMAIL_REGEX.test(recipientEmail)) {
      const msg = 'Registration has an invalid or missing email address.';
      await releaseLockWithError(msg);
      return res.status(400).json({ success: false, error: msg });
    }

    // 5. Resolve ticket types, QR tokens & generate all PDFs
    const attachments: { filename: string; content: Buffer }[] = [];
    const usedFilenames = new Map<string, number>();
    const issuedTokens: Record<number, string> = {};

    for (const record of lockedRows) {
      const { data: ticketRow } = await userSupabase
        .from('tickets')
        .select('id, ticket')
        .eq('id', record.ticket_id)
        .maybeSingle();

      const passTable = resolvePassTableServer(
        record.ticket_id,
        ticketRow?.ticket ? String(ticketRow.ticket) : undefined
      );
      if (!passTable) {
        const msg = `Unknown ticket type (ticket_id=${record.ticket_id}).`;
        await releaseLockWithError(msg);
        return res.status(400).json({ success: false, error: msg });
      }

      const { data: passRow, error: passErr } = await userSupabase
        .from(passTable)
        .select('qr_code_id')
        .eq('verified_id', record.id)
        .maybeSingle();

      if (passErr) {
        const msg = `Could not look up QR pass in ${passTable}: ${passErr.message}`;
        await releaseLockWithError(msg);
        return res.status(500).json({ success: false, error: msg });
      }

      let qrCodeId = passRow?.qr_code_id ? String(passRow.qr_code_id) : '';

      if (!qrCodeId) {
        const newToken = crypto.randomUUID();
        const { error: insertPassErr } = await userSupabase.from(passTable).insert([
          {
            verified_id: record.id,
            name: record.name,
            email: record.email,
            ticket_id: Number(record.ticket_id),
            qr_code_id: newToken,
          },
        ]);

        if (insertPassErr) {
          const msg = `Failed saving QR pass to ${passTable}: ${insertPassErr.message}`;
          await releaseLockWithError(msg);
          return res.status(500).json({ success: false, error: msg });
        }

        qrCodeId = newToken;
      }

      issuedTokens[record.id] = qrCodeId;

      const pdfBuffer = await generateTicketPdfBuffer({
        token: qrCodeId,
        passTable,
      });

      const safeBuyerName =
        record.name
          .trim()
          .replace(/[<>:"/\\|?*]+/g, '')
          .replace(/\s+/g, '_') || 'Delegate';
      const baseFilename = `${safeBuyerName}_Empyrean.pdf`;
      const count = usedFilenames.get(baseFilename) || 0;
      const pdfFilename =
        count > 0 ? baseFilename.replace(/\.pdf$/i, `_${record.id}.pdf`) : baseFilename;
      usedFilenames.set(baseFilename, count + 1);

      attachments.push({
        filename: pdfFilename,
        content: pdfBuffer,
      });
    }

    const { subject, html, text } = buildTicketConfirmationEmail(primaryRecord.name);
    const sendResult = await sendEmail({
      to: recipientEmail,
      subject,
      html,
      text,
      attachments,
    });

    if (!sendResult.success) {
      const errMsg = sendResult.error || 'Resend rejected the email request.';
      await releaseLockWithError(errMsg);
      return res.status(502).json({
        success: false,
        error: errMsg,
      });
    }

    // 7. Record accepted send status, timestamp, and Resend message ID
    const sentAt = new Date().toISOString();
    const { error: updateErr } = await userSupabase
      .from('verified')
      .update({
        email_sent: true,
        email_sent_at: sentAt,
        resend_email_id: sendResult.id || null,
        email_error: null,
      })
      .in('id', lockedIds);

    if (updateErr) {
      return res.status(200).json({
        success: true,
        verifiedId: primaryRecord.id,
        verifiedIds: lockedIds,
        email: recipientEmail,
        qrCodeId: issuedTokens[primaryRecord.id],
        issuedTokens,
        resendEmailId: sendResult.id,
        emailSentAt: sentAt,
        warning: `Email accepted by Resend (ID: ${sendResult.id}), but failed saving status: ${updateErr.message}`,
      });
    }

    return res.status(200).json({
      success: true,
      verifiedId: primaryRecord.id,
      verifiedIds: lockedIds,
      email: recipientEmail,
      qrCodeId: issuedTokens[primaryRecord.id],
      issuedTokens,
      resendEmailId: sendResult.id,
      emailSentAt: sentAt,
    });
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : 'Unexpected server error while sending ticket.';
    await releaseLockWithError(errMsg);
    return res.status(500).json({
      success: false,
      error: errMsg,
    });
  }
}
