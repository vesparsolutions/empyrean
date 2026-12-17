import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  ArrowLeft,
  Check,
  X,
  RefreshCw,
  Search,
  LogOut,
  Lock,
  Loader2,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Clock,
  Ticket,
  Download,
  ScanLine,
  MoreVertical,
  Trash2,
  Send,
  ChevronDown,
  ChevronRight,
  ShieldAlert,
} from 'lucide-react';
import QRCodeStyling from 'qr-code-styling';
import { jsPDF } from 'jspdf';
import JSZip from 'jszip';
import type { Session } from '@supabase/supabase-js';
import {
  supabase,
  fetchFestivalTickets,
  fetchAdminTableRecords,
  moveUnverifiedBooking,
  deleteAdminTicketRecord,
  sendVerifiedTicketEmail,
  sendVerifiedTicketEmailsBundle,
  fetchIssuedQrTokens,
  ensureAndSaveTicketQrToken,
  QUICK_TICKET_UTR_CODE,
  fetchCurrentUserRolePermissions,
  fetchDayCheckInCounts,
  type SupabaseTicketRow,
  type TicketRecordRow,
  type AdminTicketTable,
  type TicketPassTable,
  type RolePermissions,
  type DayCheckInCounts,
} from '../lib/supabase';

const TICKET_TEMPLATE_BY_TABLE: Record<TicketPassTable, string> = {
  early_birds: '/ticket-templates/Alldays.png',
  all_access: '/ticket-templates/Alldays.png',
  buy_four_get_one: '/ticket-templates/B4G1.png',
  couple: '/ticket-templates/Couple.png',
  day_1: '/ticket-templates/Day1.png',
  day_2: '/ticket-templates/Day2.png',
  day_3: '/ticket-templates/Day3.png',
};

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    img.src = src;
  });
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export interface AdminPageProps {
  onOpenScanner?: () => void;
  onBackToTickets?: () => void;
  onBackToHome?: () => void;
}

const formatINR = (amount: number) => {
  return `₹ ${amount.toLocaleString('en-IN', {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
};

const DEFAULT_TICKET_CATALOG: Record<number, SupabaseTicketRow> = {
  1: { id: 1, ticket: 'All Days (All Access Pass)', price: 999 },
  2: { id: 2, ticket: 'Day 1', price: 499 },
  3: { id: 3, ticket: 'Day 2', price: 299 },
  4: { id: 4, ticket: 'Day 3', price: 699 },
  5: { id: 5, ticket: 'Couple Entry', price: 1799 },
  6: { id: 6, ticket: 'Buy 4 Get 1 FREE', price: 4000 },
  7: { id: 7, ticket: 'Early Birds', price: 699 },
};

const PoweredByVespar: React.FC = () => (
  <div className="pt-8 pb-6 flex flex-col items-center justify-center select-none">
    <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-400 mb-1">
      Powered By
    </span>
    <a
      href="https://vesparsolutions.in"
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center justify-center opacity-90 hover:opacity-100 transition-opacity"
      title="Powered by Vespar Solutions"
    >
      <img
        src="/sponsors/vespar-solutions.webp"
        alt="Vespar Solutions"
        className="h-11 sm:h-12 w-auto object-contain"
      />
    </a>
  </div>
);

export const AdminPage: React.FC<AdminPageProps> = ({
  onOpenScanner,
  onBackToTickets,
  onBackToHome,
}) => {
  const [session, setSession] = useState<Session | null>(null);
  const [authChecking, setAuthChecking] = useState<boolean>(true);
  const [roleLoading, setRoleLoading] = useState<boolean>(false);
  const [rolePermissions, setRolePermissions] = useState<RolePermissions | null>(null);
  const [loginEmail, setLoginEmail] = useState<string>('');
  const [loginPassword, setLoginPassword] = useState<string>('');
  const [loginLoading, setLoginLoading] = useState<boolean>(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  type AdminViewTab = AdminTicketTable | 'vip' | 'quick';
  const [activeTab, setActiveTab] = useState<AdminViewTab>('unverified');
  const [ticketCatalog, setTicketCatalog] = useState<Record<number, SupabaseTicketRow>>(
    DEFAULT_TICKET_CATALOG
  );
  const [unverifiedRows, setUnverifiedRows] = useState<TicketRecordRow[]>([]);
  const [verifiedRows, setVerifiedRows] = useState<TicketRecordRow[]>([]);
  const [rejectedRows, setRejectedRows] = useState<TicketRecordRow[]>([]);
  const [dayCheckInCounts, setDayCheckInCounts] = useState<DayCheckInCounts>({
    day1: 0,
    day2: 0,
    day3: 0,
  });

  const [dataLoading, setDataLoading] = useState<boolean>(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [actionBanner, setActionBanner] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [processingId, setProcessingId] = useState<number | null>(null);
  const [downloadingId, setDownloadingId] = useState<number | null>(null);
  const [sendingId, setSendingId] = useState<number | null>(null);
  const [issuedQrTokens, setIssuedQrTokens] = useState<Record<number, string>>({});
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [openMenuKey, setOpenMenuKey] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    table: 'verified' | 'rejected';
    row: TicketRecordRow;
  } | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [expandedUtrGroups, setExpandedUtrGroups] = useState<Record<string, boolean>>({});
  const [batchDecisionKey, setBatchDecisionKey] = useState<string | null>(null);
  const [batchSendState, setBatchSendState] = useState<{
    groupKey: string;
    done: number;
    total: number;
  } | null>(null);

  // Close row three-dots menu when clicking outside or pressing Escape
  useEffect(() => {
    if (!openMenuKey) return;
    const handleClose = () => setOpenMenuKey(null);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenuKey(null);
    };
    window.addEventListener('click', handleClose);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('click', handleClose);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenuKey]);

  // Check existing Supabase Auth session on mount & subscribe to changes
  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (mounted) {
        setSession(data.session ?? null);
        setAuthChecking(false);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (mounted) {
        setSession(nextSession ?? null);
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  // Load ticket catalog + all three tables whenever admin is signed in
  const loadDashboardData = useCallback(async () => {
    setDataLoading(true);
    setDataError(null);

    const [catalogRows, unvRes, verRes, rejRes, issuedMap, checkInCounts] = await Promise.all([
      fetchFestivalTickets(),
      fetchAdminTableRecords('unverified'),
      fetchAdminTableRecords('verified'),
      fetchAdminTableRecords('rejected'),
      fetchIssuedQrTokens(),
      fetchDayCheckInCounts(),
    ]);

    const catalogMap: Record<number, SupabaseTicketRow> = { ...DEFAULT_TICKET_CATALOG };
    catalogRows.forEach((row) => {
      catalogMap[Number(row.id)] = row;
    });
    setTicketCatalog(catalogMap);

    setUnverifiedRows(unvRes.rows);
    setVerifiedRows(verRes.rows);
    setRejectedRows(rejRes.rows);
    setIssuedQrTokens(issuedMap);
    setDayCheckInCounts(checkInCounts);

    const firstError = unvRes.errorMessage || verRes.errorMessage || rejRes.errorMessage;
    if (firstError) {
      setDataError(firstError);
    }

    setDataLoading(false);
  }, []);

  useEffect(() => {
    let mounted = true;
    if (!session?.user?.id) {
      setRolePermissions(null);
      setRoleLoading(false);
      return;
    }

    setRoleLoading(true);
    fetchCurrentUserRolePermissions(session.user.id).then((perms) => {
      if (!mounted) return;
      setRolePermissions(perms);
      setRoleLoading(false);
      if (perms.canAccessAdmin) {
        loadDashboardData();
      }
    });

    return () => {
      mounted = false;
    };
  }, [session, loadDashboardData]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loginLoading) return;
    setLoginError(null);
    setLoginLoading(true);

    const { error } = await supabase.auth.signInWithPassword({
      email: loginEmail.trim(),
      password: loginPassword,
    });

    setLoginLoading(false);
    if (error) {
      setLoginError(error.message);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setRolePermissions(null);
    setUnverifiedRows([]);
    setVerifiedRows([]);
    setRejectedRows([]);
    setActionBanner(null);
    setDataError(null);
  };

  const handleDecision = async (
    entry: TicketRecordRow,
    targetTable: 'verified' | 'rejected'
  ) => {
    if (processingId !== null) return;
    setProcessingId(entry.id);
    setActionBanner(null);

    const result = await moveUnverifiedBooking(entry, targetTable);
    setProcessingId(null);

    if (!result.success) {
      setActionBanner({
        type: 'error',
        message: result.errorMessage || `Failed to mark entry #${entry.id} as ${targetTable}.`,
      });
      return;
    }

    // Update local state immediately
    setUnverifiedRows((prev) => prev.filter((r) => r.id !== entry.id));

    if (result.insertedRow) {
      if (targetTable === 'verified') {
        setVerifiedRows((prev) => [result.insertedRow!, ...prev]);
      } else {
        setRejectedRows((prev) => [result.insertedRow!, ...prev]);
      }
    }

    const verb = targetTable === 'verified' ? 'Verified' : 'Rejected';
    const newIdText = result.insertedRow?.id ? ` (New ${targetTable} ID #${result.insertedRow.id})` : '';
    setActionBanner({
      type: 'success',
      message: `${verb} ${entry.name}${newIdText}.`,
    });
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deletingId !== null) return;
    const { table, row } = deleteTarget;
    setDeletingId(row.id);
    setActionBanner(null);

    const result = await deleteAdminTicketRecord(table, row.id);
    setDeletingId(null);

    if (!result.success) {
      setDeleteTarget(null);
      setActionBanner({
        type: 'error',
        message: result.errorMessage || `Failed to delete #${row.id} from ${table}.`,
      });
      return;
    }

    if (table === 'verified') {
      setVerifiedRows((prev) => prev.filter((r) => r.id !== row.id));
      setIssuedQrTokens((prev) => {
        if (!(row.id in prev)) return prev;
        const next = { ...prev };
        delete next[row.id];
        return next;
      });
    } else {
      setRejectedRows((prev) => prev.filter((r) => r.id !== row.id));
    }

    setDeleteTarget(null);
    setActionBanner({
      type: 'success',
      message: `Deleted #${row.id} (${row.name}) from ${table}.`,
    });
  };

  const handleSendTicket = async (entry: TicketRecordRow, resend: boolean = false) => {
    if (sendingId !== null || !session?.access_token) return;
    setSendingId(entry.id);
    setActionBanner(null);

    const result = await sendVerifiedTicketEmail(entry.id, session.access_token, resend);
    setSendingId(null);

    if (!result.success) {
      setVerifiedRows((prev) =>
        prev.map((r) =>
          r.id === entry.id
            ? { ...r, email_error: result.errorMessage || 'Failed to send ticket email.' }
            : r
        )
      );
      setActionBanner({
        type: 'error',
        message: result.errorMessage || `Could not send ticket email to ${entry.email}.`,
      });
      return;
    }

    if (result.qrCodeId) {
      setIssuedQrTokens((prev) => ({ ...prev, [entry.id]: result.qrCodeId! }));
    }

    setVerifiedRows((prev) =>
      prev.map((r) =>
        r.id === entry.id
          ? {
              ...r,
              email_sent: true,
              email_sent_at: result.emailSentAt || new Date().toISOString(),
              resend_email_id: result.resendEmailId || r.resend_email_id || null,
              email_error: null,
            }
          : r
      )
    );

    setActionBanner({
      type: 'success',
      message:
        result.warning ||
        `${resend ? 'Re-sent' : 'Sent'} ticket PDF to ${entry.email} — accepted by Resend (ID: ${
          result.resendEmailId || 'queued'
        }).`,
    });
  };

  const handleBatchDecision = async (
    groupKey: string,
    entries: TicketRecordRow[],
    targetTable: 'verified' | 'rejected'
  ) => {
    if (processingId !== null || batchDecisionKey !== null) return;
    setBatchDecisionKey(groupKey);
    setActionBanner(null);

    const movedIds = new Set<number>();
    const insertedRows: TicketRecordRow[] = [];
    let firstError: string | null = null;

    for (const entry of entries) {
      const result = await moveUnverifiedBooking(entry, targetTable);
      if (!result.success) {
        firstError = firstError || result.errorMessage || `Failed on #${entry.id} (${entry.name}).`;
        continue;
      }
      movedIds.add(entry.id);
      if (result.insertedRow) {
        insertedRows.push(result.insertedRow);
      }
    }

    if (movedIds.size > 0) {
      setUnverifiedRows((prev) => prev.filter((r) => !movedIds.has(r.id)));
      if (insertedRows.length > 0) {
        if (targetTable === 'verified') {
          setVerifiedRows((prev) => [...insertedRows, ...prev]);
        } else {
          setRejectedRows((prev) => [...insertedRows, ...prev]);
        }
      }
    }

    setBatchDecisionKey(null);
    const verb = targetTable === 'verified' ? 'Verified' : 'Rejected';
    if (firstError) {
      setActionBanner({
        type: 'error',
        message: `${verb} ${movedIds.size} of ${entries.length} tickets. Error: ${firstError}`,
      });
    } else {
      setActionBanner({
        type: 'success',
        message: `${verb} all ${movedIds.size} tickets for UTR ${entries[0]?.utr_number || ''}.`,
      });
    }
  };

  const handleBatchSendTickets = async (
    groupKey: string,
    entries: TicketRecordRow[],
    resendAll: boolean
  ) => {
    if (sendingId !== null || batchSendState !== null || !session?.access_token) return;
    const targets = resendAll ? entries : entries.filter((e) => !e.email_sent);
    if (targets.length === 0) return;

    setBatchSendState({ groupKey, done: 0, total: targets.length });
    setActionBanner(null);

    let successCount = 0;
    let processedCount = 0;
    let firstError: string | null = null;
    const isVipGroup = isVipUtr(entries[0]?.utr_number || '');

    if (isVipGroup) {
      // Bundle VIP tickets sharing the exact same email into a single email with all PDFs attached
      const emailBuckets: TicketRecordRow[][] = [];
      const bucketIdxByEmail = new Map<string, number>();

      for (const entry of targets) {
        const emailKey = (entry.email || '').trim().toLowerCase();
        const existingIdx = bucketIdxByEmail.get(emailKey);
        if (existingIdx !== undefined) {
          emailBuckets[existingIdx].push(entry);
        } else {
          bucketIdxByEmail.set(emailKey, emailBuckets.length);
          emailBuckets.push([entry]);
        }
      }

      for (const bucket of emailBuckets) {
        const bucketIds = bucket.map((b) => b.id);
        const bucketResend = resendAll || bucket.some((b) => Boolean(b.email_sent));
        const result =
          bucket.length > 1
            ? await sendVerifiedTicketEmailsBundle(bucketIds, session.access_token, bucketResend)
            : await sendVerifiedTicketEmail(bucket[0].id, session.access_token, bucketResend);

        if (!result.success) {
          firstError = firstError || result.errorMessage || `Failed sending to ${bucket[0].email}.`;
          const idSet = new Set(bucketIds);
          setVerifiedRows((prev) =>
            prev.map((r) =>
              idSet.has(r.id)
                ? { ...r, email_error: result.errorMessage || 'Failed to send ticket email.' }
                : r
            )
          );
        } else {
          successCount += bucket.length;
          if (result.issuedTokens) {
            setIssuedQrTokens((prev) => ({ ...prev, ...result.issuedTokens }));
          } else if (result.qrCodeId) {
            setIssuedQrTokens((prev) => ({ ...prev, [bucket[0].id]: result.qrCodeId! }));
          }
          const idSet = new Set(bucketIds);
          setVerifiedRows((prev) =>
            prev.map((r) =>
              idSet.has(r.id)
                ? {
                    ...r,
                    email_sent: true,
                    email_sent_at: result.emailSentAt || new Date().toISOString(),
                    resend_email_id: result.resendEmailId || r.resend_email_id || null,
                    email_error: null,
                  }
                : r
            )
          );
        }

        processedCount += bucket.length;
        setBatchSendState({ groupKey, done: processedCount, total: targets.length });
      }
    } else {
      for (let i = 0; i < targets.length; i++) {
        const entry = targets[i];
        const result = await sendVerifiedTicketEmail(
          entry.id,
          session.access_token,
          Boolean(entry.email_sent) || resendAll
        );

        if (!result.success) {
          firstError = firstError || result.errorMessage || `Failed sending to ${entry.email}.`;
          setVerifiedRows((prev) =>
            prev.map((r) =>
              r.id === entry.id
                ? { ...r, email_error: result.errorMessage || 'Failed to send ticket email.' }
                : r
            )
          );
        } else {
          successCount += 1;
          if (result.qrCodeId) {
            setIssuedQrTokens((prev) => ({ ...prev, [entry.id]: result.qrCodeId! }));
          }
          setVerifiedRows((prev) =>
            prev.map((r) =>
              r.id === entry.id
                ? {
                    ...r,
                    email_sent: true,
                    email_sent_at: result.emailSentAt || new Date().toISOString(),
                    resend_email_id: result.resendEmailId || r.resend_email_id || null,
                    email_error: null,
                  }
                : r
            )
          );
        }

        setBatchSendState({ groupKey, done: i + 1, total: targets.length });
      }
    }

    setBatchSendState(null);
    if (firstError) {
      setActionBanner({
        type: 'error',
        message: `Sent ${successCount} of ${targets.length} tickets. Error: ${firstError}`,
      });
    } else {
      setActionBanner({
        type: 'success',
        message: `${resendAll ? 'Re-sent' : 'Sent'} all ${successCount} ticket PDFs for UTR ${
          entries[0]?.utr_number || ''
        }.`,
      });
    }
  };

  const [zippingGroupKey, setZippingGroupKey] = useState<string | null>(null);

  const buildTicketPdfForEntry = async (
    entry: TicketRecordRow
  ): Promise<{
    pdf: jsPDF;
    filename: string;
    token: string;
    table?: string;
    alreadyIssued?: boolean;
  } | null> => {
    const ticketInfo = ticketCatalog[Number(entry.ticket_id)];
    const ticketName = ticketInfo?.ticket;

    const saveResult = await ensureAndSaveTicketQrToken(entry, ticketName);

    if (!saveResult.success || !saveResult.qrCodeId) {
      setActionBanner({
        type: 'error',
        message: saveResult.errorMessage || `Could not issue ticket QR for ${entry.name}.`,
      });
      return null;
    }

    const token = saveResult.qrCodeId;
    setIssuedQrTokens((prev) => ({ ...prev, [entry.id]: token }));

    const qrCode = new QRCodeStyling({
      width: 600,
      height: 600,
      type: 'canvas',
      data: token,
      image: '/vespar-qr.png',
      margin: 18,
      qrOptions: {
        errorCorrectionLevel: 'H',
      },
      imageOptions: {
        hideBackgroundDots: true,
        imageSize: 0.21,
        margin: 6,
        crossOrigin: 'anonymous',
      },
      dotsOptions: {
        color: '#0b1839',
        type: 'rounded',
      },
      cornersSquareOptions: {
        color: '#0b1839',
        type: 'extra-rounded',
      },
      cornersDotOptions: {
        color: '#b48a3e',
        type: 'dot',
      },
      backgroundOptions: {
        color: '#ffffff',
      },
    });

    const qrRaw = await qrCode.getRawData('png');
    if (!qrRaw) {
      throw new Error('Could not generate QR image data.');
    }
    const qrBlob =
      qrRaw instanceof Blob
        ? qrRaw
        : new Blob([new Uint8Array(qrRaw as unknown as ArrayBuffer)], { type: 'image/png' });
    const qrObjectUrl = URL.createObjectURL(qrBlob);

    const templatePath =
      (saveResult.table && TICKET_TEMPLATE_BY_TABLE[saveResult.table]) ||
      '/ticket-templates/Alldays.png';

    let ticketDataUrl = '';
    let ticketWidth = 1920;
    let ticketHeight = 819;

    try {
      const [templateImg, qrImg] = await Promise.all([
        loadHtmlImage(templatePath),
        loadHtmlImage(qrObjectUrl),
      ]);

      ticketWidth = templateImg.naturalWidth || 1920;
      ticketHeight = templateImg.naturalHeight || 819;

      const canvas = document.createElement('canvas');
      canvas.width = ticketWidth;
      canvas.height = ticketHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Canvas 2D context unavailable.');
      }

      ctx.drawImage(templateImg, 0, 0, ticketWidth, ticketHeight);

      const qrSize = Math.round(ticketWidth * (240 / 1920));
      const qrX = Math.round(ticketWidth * (1739 / 1920) - qrSize / 2);
      const qrY = Math.round(ticketHeight * (408 / 819) - qrSize / 2);
      const cardRadius = Math.round(qrSize * 0.065);

      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.28)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 4;
      ctx.fillStyle = '#ffffff';
      drawRoundedRectPath(ctx, qrX, qrY, qrSize, qrSize, cardRadius);
      ctx.fill();
      ctx.restore();

      ctx.save();
      drawRoundedRectPath(ctx, qrX, qrY, qrSize, qrSize, cardRadius);
      ctx.clip();
      ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);
      ctx.restore();

      ticketDataUrl = canvas.toDataURL('image/jpeg', 0.96);
    } finally {
      URL.revokeObjectURL(qrObjectUrl);
    }

    const safeBuyerName =
      entry.name
        .trim()
        .replace(/[<>:"/\\|?*]+/g, '')
        .replace(/\s+/g, '_') || 'Delegate';

    const pdf = new jsPDF({
      orientation: 'landscape',
      unit: 'px',
      format: [ticketWidth, ticketHeight],
      hotfixes: ['px_scaling'],
    });
    pdf.addImage(ticketDataUrl, 'JPEG', 0, 0, ticketWidth, ticketHeight);

    return {
      pdf,
      filename: `${safeBuyerName}_Empyrean.pdf`,
      token,
      table: saveResult.table,
      alreadyIssued: saveResult.alreadyIssued,
    };
  };

  const handleDownloadGroupZip = async (
    groupKey: string,
    utr: string,
    rows: TicketRecordRow[]
  ) => {
    if (zippingGroupKey !== null || downloadingId !== null) return;
    setZippingGroupKey(groupKey);
    setActionBanner(null);

    try {
      const zip = new JSZip();
      const usedNames = new Map<string, number>();
      let addedCount = 0;

      for (const row of rows) {
        const result = await buildTicketPdfForEntry(row);
        if (!result) continue;

        let finalName = result.filename;
        const count = usedNames.get(finalName) || 0;
        if (count > 0) {
          finalName = finalName.replace(/\.pdf$/i, `_${row.id}.pdf`);
        }
        usedNames.set(result.filename, count + 1);

        zip.file(finalName, result.pdf.output('blob'));
        addedCount += 1;
      }

      if (addedCount === 0) {
        throw new Error('No tickets could be generated for this UTR group.');
      }

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const safeUtr = (utr || 'UTR').replace(/[^a-zA-Z0-9_-]+/g, '_');
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${safeUtr}_Empyrean_Tickets.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      setActionBanner({
        type: 'success',
        message: `Downloaded ZIP with ${addedCount} ticket PDF${addedCount === 1 ? '' : 's'} for UTR ${utr}.`,
      });
    } catch (err) {
      setActionBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to generate ZIP.',
      });
    } finally {
      setZippingGroupKey(null);
    }
  };

  const handleDownloadTicket = async (entry: TicketRecordRow) => {
    if (downloadingId !== null || zippingGroupKey !== null) return;
    setDownloadingId(entry.id);
    setActionBanner(null);

    try {
      const result = await buildTicketPdfForEntry(entry);
      if (!result) {
        setDownloadingId(null);
        return;
      }
      result.pdf.save(result.filename);

      setActionBanner({
        type: 'success',
        message: `${result.alreadyIssued ? 'Re-downloaded' : 'Issued & saved'} PDF ticket in ${
          result.table
        } for ${entry.name} (Token: ${result.token}).`,
      });
    } catch (err) {
      setActionBanner({
        type: 'error',
        message: `QR download failed: ${err instanceof Error ? err.message : 'Browser error'}`,
      });
    } finally {
      setDownloadingId(null);
    }
  };

  const VIP_UTR_CODES = useMemo(
    () =>
      new Set([
        '0XS4K-91AF',
        '0XV9M-42KP',
        '0XE7R-63QT',
        '0XN2L-85WX',
        '0XK4P-78MZ',
        '0XT8B-39JY',
      ]),
    []
  );

  const VIP_EMAIL_ENABLED_UTR_CODES = useMemo(
    () => new Set(['0XE7R-63QT', '0XK4P-78MZ', '0XT8B-39JY']),
    []
  );

  const isVipUtr = useCallback(
    (utr?: string | null) => VIP_UTR_CODES.has((utr || '').trim().toUpperCase()),
    [VIP_UTR_CODES]
  );

  const isQuickTicketUtr = useCallback(
    (utr?: string | null) =>
      (utr || '').trim().toUpperCase() === QUICK_TICKET_UTR_CODE.toUpperCase(),
    []
  );

  const regularVerifiedRows = useMemo(
    () => verifiedRows.filter((r) => !isVipUtr(r.utr_number) && !isQuickTicketUtr(r.utr_number)),
    [verifiedRows, isVipUtr, isQuickTicketUtr]
  );

  const vipVerifiedRows = useMemo(
    () => verifiedRows.filter((r) => isVipUtr(r.utr_number)),
    [verifiedRows, isVipUtr]
  );

  const quickTicketVerifiedRows = useMemo(
    () => verifiedRows.filter((r) => isQuickTicketUtr(r.utr_number)),
    [verifiedRows, isQuickTicketUtr]
  );

  const currentTabRows = useMemo(() => {
    if (activeTab === 'unverified') return unverifiedRows;
    if (activeTab === 'verified') return regularVerifiedRows;
    if (activeTab === 'vip') return vipVerifiedRows;
    if (activeTab === 'quick') return quickTicketVerifiedRows;
    return rejectedRows;
  }, [
    activeTab,
    unverifiedRows,
    regularVerifiedRows,
    vipVerifiedRows,
    quickTicketVerifiedRows,
    rejectedRows,
  ]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return currentTabRows;
    return currentTabRows.filter((row) => {
      const ticketInfo = ticketCatalog[Number(row.ticket_id)];
      return (
        (row.name || '').toLowerCase().includes(q) ||
        (row.email || '').toLowerCase().includes(q) ||
        (row.mobile || '').toLowerCase().includes(q) ||
        (row.college || '').toLowerCase().includes(q) ||
        (row.utr_number || '').toLowerCase().includes(q) ||
        String(row.id).includes(q) ||
        (ticketInfo?.ticket.toLowerCase().includes(q) ?? false)
      );
    });
  }, [currentTabRows, searchQuery, ticketCatalog]);

  const getEffectivePrice = useCallback(
    (row: TicketRecordRow) => {
      if (isVipUtr(row.utr_number) || isQuickTicketUtr(row.utr_number)) return 0;
      return Number(ticketCatalog[Number(row.ticket_id)]?.price || 0);
    },
    [ticketCatalog, isVipUtr, isQuickTicketUtr]
  );

  const sumAmounts = useCallback(
    (rows: TicketRecordRow[]) => rows.reduce((sum, r) => sum + getEffectivePrice(r), 0),
    [getEffectivePrice]
  );

  // Group rows sharing the exact same non-empty UTR so multi-ticket orders show total amount & batch actions
  const utrGroups = useMemo(() => {
    const groups: {
      key: string;
      utr: string;
      rows: TicketRecordRow[];
      totalAmount: number;
    }[] = [];
    const indexByKey = new Map<string, number>();

    for (const row of filteredRows) {
      const normalizedUtr = (row.utr_number || '').trim();
      const groupByName = normalizedUtr.toUpperCase() === '0XS4K-91AF';
      const trimmedName = (row.name || '').trim();
      const groupKey = groupByName
        ? `${activeTab}::vip::${trimmedName || `single-${row.id}`}`
        : normalizedUtr
        ? `${activeTab}::${normalizedUtr}`
        : `${activeTab}::single-${row.id}`;
      const price = getEffectivePrice(row);
      const existingIdx = indexByKey.get(groupKey);
      if (existingIdx !== undefined) {
        groups[existingIdx].rows.push(row);
        groups[existingIdx].totalAmount += price;
      } else {
        indexByKey.set(groupKey, groups.length);
        groups.push({
          key: groupKey,
          utr: row.utr_number || '',
          rows: [row],
          totalAmount: price,
        });
      }
    }

    return groups;
  }, [filteredRows, activeTab, getEffectivePrice]);

  const verifiedUtrSet = useMemo(() => {
    const set = new Set<string>();
    for (const r of verifiedRows) {
      const norm = r.utr_number.trim().toLowerCase();
      if (norm) set.add(norm);
    }
    return set;
  }, [verifiedRows]);

  // ---------------------------------------------------------------------------
  // AUTH LOADING SCREEN
  // ---------------------------------------------------------------------------
  if (authChecking) {
    return (
      <div className="min-h-screen bg-white text-slate-900 font-body flex items-center justify-center">
        <div className="flex items-center gap-2.5 text-sm text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Checking admin session...</span>
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // ADMIN SIGN-IN GATE
  // ---------------------------------------------------------------------------
  if (!session) {
    return (
      <div className="min-h-screen bg-white text-slate-900 font-body antialiased flex flex-col">
        <header className="w-full bg-white border-b border-slate-100">
          <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-18 flex items-center justify-between">
            <button
              type="button"
              onClick={onBackToHome}
              className="flex items-center gap-2.5 cursor-pointer group focus:outline-none"
              title="Back to Empyrean Website"
            >
              <img
                src="/assets/empyrean/logo-empyrean.webp"
                alt="Empyrean — Annual Fest of IIM Jammu"
                className="h-10 sm:h-12 w-auto object-contain"
              />
            </button>

            <div className="flex items-center gap-2.5">
              {onOpenScanner && (
              <button
                type="button"
                onClick={onOpenScanner}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
              >
                <ScanLine className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Gate Scanner</span>
              </button>
            )}

            {onBackToTickets && (
                <button
                  type="button"
                  onClick={onBackToTickets}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <Ticket className="w-3.5 h-3.5" />
                  <span>Tickets Page</span>
                </button>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 flex flex-col items-center justify-center px-4 py-12">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-[0_4px_24px_rgba(15,23,42,0.06)]">
            <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-800 flex items-center justify-center mb-4">
              <Lock className="w-5 h-5" />
            </div>

            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
              Admin Verification Portal
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Sign in with your authorised Supabase admin account to verify or reject ticket UTR submissions.
            </p>

            {loginError && (
              <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{loginError}</span>
              </div>
            )}

            <form onSubmit={handleSignIn} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="admin-email"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Admin Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="empyrean@iimj.ac.in"
                  className="w-full h-10 px-3.5 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder-slate-400 focus:border-slate-900 focus:outline-none transition-colors"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Password
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full h-10 px-3.5 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder-slate-400 focus:border-slate-900 focus:outline-none transition-colors"
                />
              </div>

              <button
                type="submit"
                disabled={loginLoading}
                className="w-full py-2.5 rounded-lg bg-[#0f172a] hover:bg-black disabled:bg-slate-600 text-white text-sm font-semibold transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
              >
                {loginLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Signing In...</span>
                  </>
                ) : (
                  <span>Sign In to Dashboard</span>
                )}
              </button>
            </form>
          </div>

          <PoweredByVespar />
        </main>
      </div>
    );
  }

  if (roleLoading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center text-slate-600 text-sm">
        <Loader2 className="w-5 h-5 animate-spin mr-2" />
        Verifying admin role permissions...
      </div>
    );
  }

  if (!rolePermissions?.canAccessAdmin) {
    return (
      <div className="min-h-screen bg-white text-slate-900 font-body antialiased flex flex-col">
        <header className="w-full bg-white border-b border-slate-100">
          <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-18 flex items-center justify-between">
            <button
              type="button"
              onClick={onBackToHome}
              className="flex items-center gap-2.5 cursor-pointer group focus:outline-none"
              title="Back to Empyrean Website"
            >
              <img
                src="/assets/empyrean/logo-empyrean.webp"
                alt="Empyrean — Annual Fest of IIM Jammu"
                className="h-10 sm:h-12 w-auto object-contain"
              />
            </button>
            <div className="flex items-center gap-2.5">
              {rolePermissions?.canAccessScanner && onOpenScanner && (
                <button
                  type="button"
                  onClick={onOpenScanner}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                >
                  <ScanLine className="w-3.5 h-3.5" />
                  <span>Open Gate Scanner</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0f172a] hover:bg-black text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 flex flex-col items-center justify-center px-4 py-12">
          <div className="w-full max-w-md bg-[#f8fafc] border border-slate-200/80 rounded-2xl p-6 sm:p-8 shadow-sm">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-red-600">
              <ShieldAlert className="w-4 h-4" />
              <span>Access Denied</span>
            </div>
            <h1 className="mt-2 text-xl sm:text-2xl font-bold text-slate-900">
              Admin Role Required
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
              Signed in as <span className="font-semibold text-slate-900">{session.user.email}</span>.{' '}
              {rolePermissions?.roleId
                ? `Role ${rolePermissions.roleId} (${rolePermissions.roleName}) only allows access to ${
                    rolePermissions.canAccessScanner ? 'Gate Scanner' : 'assigned portals'
                  }.`
                : 'This account has no assigned role in user_roles yet.'}
            </p>
            {rolePermissions?.errorMessage && (
              <p className="mt-2 text-xs text-red-600 font-medium">
                {rolePermissions.errorMessage}
              </p>
            )}
            <div className="mt-4 p-3 rounded-xl bg-white border border-slate-200 text-[11px] font-mono text-slate-600 break-all">
              UID: {session.user.id}
            </div>
            <div className="mt-5 flex items-center gap-2.5">
              {rolePermissions?.canAccessScanner && onOpenScanner && (
                <button
                  type="button"
                  onClick={onOpenScanner}
                  className="flex-1 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
                >
                  <ScanLine className="w-3.5 h-3.5" />
                  <span>Go to Gate Scanner</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleSignOut}
                className="flex-1 py-2.5 rounded-lg bg-[#0f172a] hover:bg-black text-white text-xs font-semibold transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
          <PoweredByVespar />
        </main>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // AUTHENTICATED ADMIN DASHBOARD
  // ---------------------------------------------------------------------------
  return (
    <div className="min-h-screen bg-white text-slate-900 font-body antialiased selection:bg-[#0f172a] selection:text-white flex flex-col">
      {/* Top Navbar */}
      <header className="w-full bg-white border-b border-slate-100">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-18 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToHome}
              className="flex items-center cursor-pointer focus:outline-none"
              title="Back to Empyrean Website"
            >
              <img
                src="/assets/empyrean/logo-empyrean.webp"
                alt="Empyrean — Annual Fest of IIM Jammu"
                className="h-9 sm:h-11 w-auto object-contain"
              />
            </button>
            <span className="hidden sm:inline-block px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-semibold uppercase tracking-wider">
              Admin
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={loadDashboardData}
              disabled={dataLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
              title="Refresh entries"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${dataLoading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            {onOpenScanner && (
              <button
                type="button"
                onClick={onOpenScanner}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
              >
                <ScanLine className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Gate Scanner</span>
              </button>
            )}

            {onBackToTickets && (
              <button
                type="button"
                onClick={onBackToTickets}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Tickets Page</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0f172a] hover:bg-black text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1240px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Title Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
              Ticket Verification Dashboard
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Review pending UTR submissions and move entries to Verified or Rejected.
            </p>
          </div>
          <div className="text-xs text-slate-500 flex items-center gap-2">
            <span>
              Signed in as <span className="font-semibold text-slate-800">{session.user.email}</span>
            </span>
            {rolePermissions?.roleId && (
              <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-semibold">
                Role {rolePermissions.roleId}
              </span>
            )}
          </div>
        </div>

        {/* Summary Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <div className="bg-[#f8fafc] border border-slate-200/80 rounded-xl p-4 sm:p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase tracking-wider">
              <span>Unverified Queue</span>
              <Clock className="w-4 h-4 text-amber-600" />
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-bold text-slate-900">{unverifiedRows.length}</span>
              <span className="text-xs font-semibold text-slate-600">
                {formatINR(sumAmounts(unverifiedRows))}
              </span>
            </div>
          </div>

          <div className="bg-[#f8fafc] border border-slate-200/80 rounded-xl p-4 sm:p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase tracking-wider">
              <span>Verified Passes</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-bold text-slate-900">{verifiedRows.length}</span>
              <span className="text-xs font-semibold text-emerald-700">
                {formatINR(sumAmounts(verifiedRows))}
              </span>
            </div>
          </div>

          <div className="bg-[#f8fafc] border border-slate-200/80 rounded-xl p-4 sm:p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase tracking-wider">
              <span>Rejected Entries</span>
              <XCircle className="w-4 h-4 text-red-600" />
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-bold text-slate-900">{rejectedRows.length}</span>
            </div>
          </div>
        </div>

        {/* Gate Check-In Counts per Day */}
        <div className="grid grid-cols-3 gap-3 sm:gap-4 mb-6">
          <div className="bg-[#f8fafc] border border-slate-200/80 rounded-xl p-3.5 sm:p-4">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Day 1 Checked In
            </span>
            <div className="mt-1.5 text-xl sm:text-2xl font-bold text-emerald-700">
              {dayCheckInCounts.day1}
            </div>
          </div>
          <div className="bg-[#f8fafc] border border-slate-200/80 rounded-xl p-3.5 sm:p-4">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Day 2 Checked In
            </span>
            <div className="mt-1.5 text-xl sm:text-2xl font-bold text-emerald-700">
              {dayCheckInCounts.day2}
            </div>
          </div>
          <div className="bg-[#f8fafc] border border-slate-200/80 rounded-xl p-3.5 sm:p-4">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Day 3 Checked In
            </span>
            <div className="mt-1.5 text-xl sm:text-2xl font-bold text-emerald-700">
              {dayCheckInCounts.day3}
            </div>
          </div>
        </div>

        {/* Permission / Error Alert */}
        {dataError && (
          <div className="mb-5 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs sm:text-sm space-y-2">
            <div className="flex items-center gap-2 font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Supabase Permission / Query Error: {dataError}</span>
            </div>
            <p className="text-xs text-red-700 leading-relaxed">
              Make sure your <code className="font-mono bg-red-100 px-1 rounded">authenticated</code> role has{' '}
              <code className="font-mono bg-red-100 px-1 rounded">SELECT, INSERT, DELETE</code> on{' '}
              <code className="font-mono bg-red-100 px-1 rounded">unverified</code> and{' '}
              <code className="font-mono bg-red-100 px-1 rounded">SELECT, INSERT</code> on{' '}
              <code className="font-mono bg-red-100 px-1 rounded">verified</code> and{' '}
              <code className="font-mono bg-red-100 px-1 rounded">rejected</code> (plus RLS policies for{' '}
              <code className="font-mono bg-red-100 px-1 rounded">TO authenticated</code>).
            </p>
          </div>
        )}

        {/* Action Feedback Banner */}
        {actionBanner && (
          <div
            className={`mb-5 px-4 py-3 rounded-xl border text-xs sm:text-sm font-medium flex items-center justify-between gap-3 ${
              actionBanner.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            <span>{actionBanner.message}</span>
            <button
              type="button"
              onClick={() => setActionBanner(null)}
              className="p-1 hover:opacity-70 cursor-pointer"
              aria-label="Dismiss message"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Tabs & Search Controls */}
        <div className="bg-[#f8fafc] border border-slate-200/80 rounded-2xl p-4 sm:p-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
            {/* Tabs */}
            <div className="inline-flex flex-wrap items-center bg-white border border-slate-200 rounded-xl p-1 gap-1 self-start">
              {(
                [
                  { id: 'unverified', label: 'Unverified', count: unverifiedRows.length },
                  { id: 'verified', label: 'Verified', count: regularVerifiedRows.length },
                  { id: 'vip', label: 'VIP Passes', count: vipVerifiedRows.length },
                  { id: 'quick', label: 'Quick Tickets', count: quickTicketVerifiedRows.length },
                  { id: 'rejected', label: 'Rejected', count: rejectedRows.length },
                ] as { id: AdminViewTab; label: string; count: number }[]
              ).map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-2 ${
                      isActive
                        ? 'bg-[#0f172a] text-white'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] leading-none ${
                        isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Search Box */}
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, UTR, email, college..."
                className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 bg-white text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>

          {/* Entries List / Table */}
          {dataLoading && currentTabRows.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500 flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Loading entries from {activeTab}...</span>
            </div>
          ) : filteredRows.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
              {searchQuery.trim()
                ? `No entries matching "${searchQuery.trim()}" in ${activeTab}.`
                : `No entries in ${activeTab} right now.`}
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl overflow-visible">
              <div className="overflow-x-auto overflow-y-visible">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-[#f8fafc] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-4">ID</th>
                      <th className="py-3 px-4">Name &amp; Contact</th>
                      <th className="py-3 px-4">Ticket Type</th>
                      <th className="py-3 px-4">Amount Paid</th>
                      <th className="py-3 px-4">UTR / Reference</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                    {utrGroups.map((group, groupIndex) => {
                      const renderTicketRow = (
                        row: TicketRecordRow,
                        openUpward: boolean,
                        isNested: boolean = false
                      ) => {
                        const ticketInfo = ticketCatalog[Number(row.ticket_id)];
                        const ticketName = ticketInfo?.ticket || `Ticket #${row.ticket_id}`;
                        const amountPaid = getEffectivePrice(row);
                        const isRowBusy = processingId === row.id;
                        const isDownloadingRow = downloadingId === row.id;
                        const isSendingRow = sendingId === row.id;
                        const issuedToken = issuedQrTokens[row.id];
                        const isEmailSent = Boolean(row.email_sent);
                        const hasSendFailure =
                          !isEmailSent &&
                          Boolean(row.email_error) &&
                          !String(row.email_error).startsWith('sending:');
                        const menuKey = `${activeTab}-${row.id}`;
                        const isMenuOpen = openMenuKey === menuKey;

                        return (
                          <tr
                            key={row.id}
                            className={`transition-colors ${
                              isNested ? 'bg-slate-50/75 hover:bg-slate-100/70' : 'hover:bg-slate-50/70'
                            }`}
                          >
                            <td className="py-3.5 px-4 font-mono text-xs font-semibold text-slate-500 whitespace-nowrap">
                              {isNested && <span className="text-slate-300 mr-1.5">└</span>}#{row.id}
                            </td>

                            <td className="py-3.5 px-4 min-w-[210px]">
                              <div className="font-semibold text-slate-900">{row.name}</div>
                              <div className="text-xs text-slate-500 mt-0.5">
                                {row.email} • {row.mobile}
                              </div>
                              <div className="text-[11px] text-slate-400 mt-0.5">
                                {row.college}
                              </div>
                            </td>

                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <span className="inline-block px-2.5 py-1 rounded-md bg-slate-100 text-slate-800 text-xs font-semibold">
                                {ticketName}
                              </span>
                            </td>

                            <td className="py-3.5 px-4 font-bold text-slate-900 whitespace-nowrap">
                              {ticketInfo ? formatINR(amountPaid) : '—'}
                            </td>

                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <span className="inline-block font-mono text-xs font-semibold bg-[#f8fafc] border border-slate-200 text-slate-800 px-2.5 py-1 rounded">
                                {row.utr_number}
                              </span>
                              {activeTab === 'unverified' &&
                                verifiedUtrSet.has(row.utr_number.trim().toLowerCase()) && (
                                  <div className="mt-1">
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-50 border border-red-200 text-red-700 text-[10px] font-semibold">
                                      <AlertCircle className="w-3 h-3 shrink-0" />
                                      <span>Duplicate UPI error</span>
                                    </span>
                                  </div>
                                )}
                            </td>

                            {activeTab === 'unverified' && (
                              <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                <div className="inline-flex items-center justify-end gap-2">
                                  <button
                                    type="button"
                                    disabled={processingId !== null || batchDecisionKey !== null}
                                    onClick={() => handleDecision(row, 'verified')}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold transition-colors cursor-pointer"
                                  >
                                    {isRowBusy ? (
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                                    )}
                                    <span>Accept</span>
                                  </button>

                                  <button
                                    type="button"
                                    disabled={processingId !== null || batchDecisionKey !== null}
                                    onClick={() => handleDecision(row, 'rejected')}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-600 hover:text-white hover:border-red-600 disabled:opacity-50 text-red-700 text-xs font-semibold transition-colors cursor-pointer"
                                  >
                                    <X className="w-3.5 h-3.5 stroke-[2.5]" />
                                    <span>Reject</span>
                                  </button>
                                </div>
                              </td>
                            )}

                            {(activeTab === 'verified' ||
                              activeTab === 'vip' ||
                              activeTab === 'quick') && (
                              <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                <div className="inline-flex items-center justify-end gap-2">
                                  {issuedToken && (
                                    <span
                                      className="hidden xl:inline-block px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200/70 text-[10px] font-semibold"
                                      title={`QR Token: ${issuedToken}`}
                                    >
                                      QR Issued
                                    </span>
                                  )}

                                  {isEmailSent && !isSendingRow && (
                                    <span
                                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200/70 text-[10px] font-semibold"
                                      title={`Accepted by Resend${
                                        row.email_sent_at
                                          ? ` at ${new Date(row.email_sent_at).toLocaleString('en-IN')}`
                                          : ''
                                      }${row.resend_email_id ? ` (ID: ${row.resend_email_id})` : ''}`}
                                    >
                                      <CheckCircle2 className="w-3 h-3" />
                                      <span>Sent</span>
                                    </span>
                                  )}

                                  {!(isNested && isVipUtr(row.utr_number)) && (
                                    <>
                                      {isSendingRow ? (
                                        <button
                                          type="button"
                                          disabled
                                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0f172a] opacity-65 text-white text-xs font-semibold cursor-not-allowed"
                                        >
                                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                          <span>Sending...</span>
                                        </button>
                                      ) : isEmailSent ? (
                                        <button
                                          type="button"
                                          disabled={sendingId !== null || batchSendState !== null}
                                          onClick={() => handleSendTicket(row, true)}
                                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 hover:border-slate-900 disabled:opacity-50 text-slate-800 text-xs font-semibold transition-colors cursor-pointer"
                                          title={`Resend ticket PDF to ${row.email}`}
                                        >
                                          <RefreshCw className="w-3.5 h-3.5" />
                                          <span>Resend Ticket</span>
                                        </button>
                                      ) : (
                                        <button
                                          type="button"
                                          disabled={sendingId !== null || batchSendState !== null}
                                          onClick={() => handleSendTicket(row, false)}
                                          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg disabled:opacity-50 text-white text-xs font-semibold transition-colors cursor-pointer ${
                                            hasSendFailure
                                              ? 'bg-red-600 hover:bg-red-700'
                                              : 'bg-[#0f172a] hover:bg-black'
                                          }`}
                                          title={
                                            hasSendFailure
                                              ? `Previous attempt failed: ${row.email_error}`
                                              : `Send ticket PDF to ${row.email}`
                                          }
                                        >
                                          <Send className="w-3.5 h-3.5" />
                                          <span>{hasSendFailure ? 'Retry Send' : 'Send Ticket'}</span>
                                        </button>
                                      )}
                                    </>
                                  )}

                                  {/* Three-dots Action Menu */}
                                  <div
                                    className="relative"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setOpenMenuKey(isMenuOpen ? null : menuKey)
                                      }
                                      className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
                                      aria-label={`More actions for ${row.name}`}
                                      aria-expanded={isMenuOpen}
                                    >
                                      <MoreVertical className="w-4 h-4" />
                                    </button>

                                    {isMenuOpen && (
                                      <div
                                        className={`absolute right-0 ${
                                          openUpward ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
                                        } w-44 bg-white border border-slate-200 rounded-xl shadow-lg py-1 z-30 text-left`}
                                      >
                                        <button
                                          type="button"
                                          disabled={downloadingId !== null}
                                          onClick={() => {
                                            setOpenMenuKey(null);
                                            handleDownloadTicket(row);
                                          }}
                                          className="w-full px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2 transition-colors cursor-pointer"
                                        >
                                          {isDownloadingRow ? (
                                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                          ) : (
                                            <Download className="w-3.5 h-3.5" />
                                          )}
                                          <span>Download Ticket PDF</span>
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setOpenMenuKey(null);
                                            setDeleteTarget({ table: 'verified', row });
                                          }}
                                          className="w-full px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 flex items-center gap-2 transition-colors cursor-pointer"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                          <span>Delete Ticket</span>
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </td>
                            )}

                            {activeTab === 'rejected' && (
                              <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                <div className="inline-flex items-center justify-end">
                                  <div
                                    className="relative"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setOpenMenuKey(isMenuOpen ? null : menuKey)
                                      }
                                      className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
                                      aria-label={`More actions for ${row.name}`}
                                      aria-expanded={isMenuOpen}
                                    >
                                      <MoreVertical className="w-4 h-4" />
                                    </button>

                                    {isMenuOpen && (
                                      <div
                                        className={`absolute right-0 ${
                                          openUpward ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
                                        } w-40 bg-white border border-slate-200 rounded-xl shadow-lg py-1 z-30 text-left`}
                                      >
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setOpenMenuKey(null);
                                            setDeleteTarget({ table: 'rejected', row });
                                          }}
                                          className="w-full px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 flex items-center gap-2 transition-colors cursor-pointer"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                          <span>Delete Ticket</span>
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </td>
                            )}
                          </tr>
                        );
                      };

                      if (group.rows.length === 1) {
                        const openUpward = groupIndex >= utrGroups.length - 2 && utrGroups.length > 2;
                        return renderTicketRow(group.rows[0], openUpward, false);
                      }

                      const first = group.rows[0];
                      const isExpanded = Boolean(expandedUtrGroups[group.key]);
                      const extraCount = group.rows.length - 1;
                      const distinctTicketNames = Array.from(
                        new Set(
                          group.rows.map(
                            (r) => ticketCatalog[Number(r.ticket_id)]?.ticket || `Ticket #${r.ticket_id}`
                          )
                        )
                      );
                      const groupTicketSummary =
                        distinctTicketNames.length === 1
                          ? `${distinctTicketNames[0]} × ${group.rows.length}`
                          : `${group.rows.length} Tickets (Mixed)`;

                      const isBatchDeciding = batchDecisionKey === group.key;
                      const isBatchSending = batchSendState?.groupKey === group.key;
                      const allSentInGroup = group.rows.every((r) => Boolean(r.email_sent));
                      const sentCountInGroup = group.rows.filter((r) => Boolean(r.email_sent)).length;

                      return (
                        <React.Fragment key={group.key}>
                          <tr className="bg-amber-50/35 hover:bg-amber-50/60 transition-colors">
                            <td className="py-3.5 px-4 font-mono text-xs font-semibold text-slate-600 whitespace-nowrap">
                              <span className="inline-flex items-center px-2 py-0.5 rounded bg-amber-100/80 text-amber-900 border border-amber-200/80 text-[11px] font-bold">
                                {group.rows.length}x
                              </span>
                            </td>

                            <td className="py-3.5 px-4 min-w-[230px]">
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedUtrGroups((prev) => ({
                                      ...prev,
                                      [group.key]: !prev[group.key],
                                    }))
                                  }
                                  className="inline-flex items-center gap-1.5 text-left font-semibold text-slate-900 hover:text-black cursor-pointer group"
                                  aria-expanded={isExpanded}
                                  title={isExpanded ? 'Collapse tickets' : 'Expand all tickets in this UTR'}
                                >
                                  <span className="w-5 h-5 rounded-md bg-white border border-slate-200 group-hover:border-slate-400 flex items-center justify-center shrink-0">
                                    {isExpanded ? (
                                      <ChevronDown className="w-3.5 h-3.5 text-slate-700" />
                                    ) : (
                                      <ChevronRight className="w-3.5 h-3.5 text-slate-700" />
                                    )}
                                  </span>
                                  <span>{first.name}</span>
                                  <span className="px-1.5 py-0.5 rounded-full bg-slate-900 text-white text-[10px] font-bold leading-none">
                                    +{extraCount}
                                  </span>
                                </button>
                              </div>
                              <div className="text-xs text-slate-500 mt-0.5 pl-6">
                                {first.email} • {first.mobile}
                              </div>
                              <div className="text-[11px] text-slate-400 mt-0.5 pl-6">
                                Click arrow to view all {group.rows.length} passes
                              </div>
                            </td>

                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <span className="inline-block px-2.5 py-1 rounded-md bg-white border border-slate-200 text-slate-800 text-xs font-semibold">
                                {groupTicketSummary}
                              </span>
                            </td>

                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <div className="font-bold text-slate-900">{formatINR(group.totalAmount)}</div>
                              <div className="text-[10px] font-medium text-slate-500">
                                Total for {group.rows.length} passes
                              </div>
                            </td>

                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <span className="inline-block font-mono text-xs font-semibold bg-white border border-slate-200 text-slate-800 px-2.5 py-1 rounded">
                                {group.utr}
                              </span>
                              {activeTab === 'unverified' &&
                                verifiedUtrSet.has(group.utr.trim().toLowerCase()) && (
                                  <div className="mt-1">
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-50 border border-red-200 text-red-700 text-[10px] font-semibold">
                                      <AlertCircle className="w-3 h-3 shrink-0" />
                                      <span>Duplicate UPI error</span>
                                    </span>
                                  </div>
                                )}
                            </td>

                            {activeTab === 'unverified' && (
                              <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                <div className="inline-flex items-center justify-end gap-2">
                                  <button
                                    type="button"
                                    disabled={processingId !== null || batchDecisionKey !== null}
                                    onClick={() =>
                                      handleBatchDecision(group.key, group.rows, 'verified')
                                    }
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold transition-colors cursor-pointer"
                                  >
                                    {isBatchDeciding ? (
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                                    )}
                                    <span>Verify All ({group.rows.length})</span>
                                  </button>

                                  <button
                                    type="button"
                                    disabled={processingId !== null || batchDecisionKey !== null}
                                    onClick={() =>
                                      handleBatchDecision(group.key, group.rows, 'rejected')
                                    }
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-600 hover:text-white hover:border-red-600 disabled:opacity-50 text-red-700 text-xs font-semibold transition-colors cursor-pointer"
                                  >
                                    <X className="w-3.5 h-3.5 stroke-[2.5]" />
                                    <span>Reject All</span>
                                  </button>
                                </div>
                              </td>
                            )}

                            {(activeTab === 'verified' ||
                              activeTab === 'vip' ||
                              activeTab === 'quick') && (
                              <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                <div className="inline-flex items-center justify-end gap-2">
                                  <button
                                    type="button"
                                    disabled={zippingGroupKey !== null || downloadingId !== null}
                                    onClick={() =>
                                      handleDownloadGroupZip(group.key, group.utr, group.rows)
                                    }
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 hover:border-slate-900 disabled:opacity-50 text-slate-800 text-xs font-semibold transition-colors cursor-pointer"
                                    title="Download ZIP of all ticket PDFs in this UTR group"
                                  >
                                    {zippingGroupKey === group.key ? (
                                      <>
                                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                        <span>Zipping...</span>
                                      </>
                                    ) : (
                                      <>
                                        <Download className="w-3.5 h-3.5" />
                                        <span>Download ZIP</span>
                                      </>
                                    )}
                                  </button>

                                  {(!isVipUtr(group.utr) ||
                                    VIP_EMAIL_ENABLED_UTR_CODES.has(
                                      group.utr.trim().toUpperCase()
                                    )) && (
                                    <>
                                      {allSentInGroup && !isBatchSending && (
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200/70 text-[10px] font-semibold">
                                          <CheckCircle2 className="w-3 h-3" />
                                          <span>All Sent</span>
                                        </span>
                                      )}

                                      {isBatchSending ? (
                                        <button
                                          type="button"
                                          disabled
                                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0f172a] opacity-65 text-white text-xs font-semibold cursor-not-allowed"
                                        >
                                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                          <span>
                                            Sending {batchSendState.done}/{batchSendState.total}...
                                          </span>
                                        </button>
                                      ) : allSentInGroup ? (
                                        <button
                                          type="button"
                                          disabled={sendingId !== null || batchSendState !== null}
                                          onClick={() =>
                                            handleBatchSendTickets(group.key, group.rows, true)
                                          }
                                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 hover:border-slate-900 disabled:opacity-50 text-slate-800 text-xs font-semibold transition-colors cursor-pointer"
                                        >
                                          <RefreshCw className="w-3.5 h-3.5" />
                                          <span>
                                            {isVipUtr(group.utr) ? 'Resend Bundle' : 'Resend All'} ({group.rows.length})
                                          </span>
                                        </button>
                                      ) : (
                                        <button
                                          type="button"
                                          disabled={sendingId !== null || batchSendState !== null}
                                          onClick={() =>
                                            handleBatchSendTickets(group.key, group.rows, false)
                                          }
                                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0f172a] hover:bg-black disabled:opacity-50 text-white text-xs font-semibold transition-colors cursor-pointer"
                                        >
                                          <Send className="w-3.5 h-3.5" />
                                          <span>
                                            {isVipUtr(group.utr) ? 'Send Bundle' : 'Send to All'} ({group.rows.length - sentCountInGroup})
                                          </span>
                                        </button>
                                      )}
                                    </>
                                  )}
                                </div>
                              </td>
                            )}

                            {activeTab === 'rejected' && (
                              <td className="py-3.5 px-4 text-right whitespace-nowrap text-xs text-slate-400">
                                Expand to manage
                              </td>
                            )}
                          </tr>

                          {isExpanded &&
                            group.rows.map((childRow, childIdx) => {
                              const isNearBottom =
                                groupIndex >= utrGroups.length - 1 &&
                                childIdx >= group.rows.length - 2;
                              return renderTicketRow(childRow, isNearBottom, true);
                            })}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <PoweredByVespar />
      </main>

      {/* Delete Ticket Confirmation Modal */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-ticket-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn"
        >
          <div className="relative w-full max-w-md bg-white rounded-2xl p-6 shadow-2xl border border-slate-100 animate-scaleUp">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h2
                  id="delete-ticket-modal-title"
                  className="text-base sm:text-lg font-bold text-slate-900"
                >
                  Delete Ticket #{deleteTarget.row.id}?
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                  Are you sure you want to permanently delete{' '}
                  <span className="font-semibold text-slate-900">
                    {deleteTarget.row.name}
                  </span>{' '}
                  from <span className="font-semibold">{deleteTarget.table}</span>?
                  {deleteTarget.table === 'verified' &&
                    ' Any issued QR pass for this entry will also be removed and revoked.'}
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={deletingId !== null}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingId !== null}
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5"
              >
                {deletingId !== null ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Ticket</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
