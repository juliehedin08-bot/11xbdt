import { DepositRequest, WithdrawalRequest, UserRegistration } from '../types';
import type { NotificationUserMeta } from './telegramService';

export interface NtfyCopyAction {
  action: 'copy';
  label: string;
  value: string;
  clear?: boolean;
}

export interface NtfyMessagePayload {
  title: string;
  message: string;
  priority?: 1 | 2 | 3 | 4 | 5;
  tags?: string[];
  actions?: NtfyCopyAction[];
}

export interface NtfySendResult {
  success: boolean;
  message?: string;
}

export const DEFAULT_NTFY_SERVER_URL = 'https://ntfy.sh';

function makeCopyAction(label: string, rawValue?: string | number | null): NtfyCopyAction | null {
  const clean = String(rawValue ?? '').trim();
  if (!clean) return null;
  return {
    action: 'copy',
    label,
    value: clean.slice(0, 256),
  };
}

function buildUsernamePasswordActions(
  username?: string | null,
  password?: string | null
): NtfyCopyAction[] {
  return [
    makeCopyAction('ইউজারনেম কপি', username),
    makeCopyAction('পাসওয়ার্ড কপি', password),
  ].filter((a): a is NtfyCopyAction => a !== null);
}

const NTFY_RETRY_DELAYS_MS = [600, 1400, 2600, 4000];

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalizeAuthToken(raw?: string): string {
  const cleaned = String(raw ?? '').trim().replace(/\s+/g, '');
  if (!cleaned || cleaned.length > 256 || !/^[A-Za-z0-9._~+/=-]+$/.test(cleaned)) {
    return '';
  }
  return cleaned;
}

export async function sendNtfyNotification(
  payload: NtfyMessagePayload,
  config?: { topic?: string; serverUrl?: string; authToken?: string }
): Promise<NtfySendResult> {
  const topic = config?.topic?.trim();
  if (!topic) {
    return { success: false, message: 'ntfy টপিক নাম সেট করা নেই' };
  }

  const rawServer = (config?.serverUrl || DEFAULT_NTFY_SERVER_URL).trim();
  const baseUrl = (rawServer || DEFAULT_NTFY_SERVER_URL).replace(/\/+$/, '');
  const authToken = normalizeAuthToken(config?.authToken);
  const actions = (payload.actions || []).slice(0, 3);

  const requestBody = {
    topic,
    title: payload.title,
    message: payload.message,
    priority: payload.priority ?? 4,
    tags: payload.tags,
    ...(actions.length > 0 ? { actions } : {}),
  };

  const relayBodyJson = JSON.stringify({
    ...requestBody,
    serverUrl: baseUrl,
    ...(authToken ? { authToken } : {}),
  });

  // keepalive helps ensure the request completes even if the user navigates away quickly
  const useKeepalive = relayBodyJson.length < 60000;

  // Primary: same-origin server-side relay with retries for transient 429/5xx/network issues
  let lastErrorMessage = '';
  let relayUnavailable = false;

  for (let attempt = 0; attempt <= NTFY_RETRY_DELAYS_MS.length; attempt++) {
    try {
      const relayRes = await fetch('/api/ntfy-send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: relayBodyJson,
        ...(useKeepalive ? { keepalive: true } : {}),
      });

      if (relayRes.ok) {
        return { success: true };
      }

      if (relayRes.status === 404 || relayRes.status === 405) {
        relayUnavailable = true;
        break;
      }

      const relayJson = await relayRes.json().catch(() => null);
      const msg = relayJson?.message || `HTTP ${relayRes.status}`;
      lastErrorMessage =
        relayRes.status === 429
          ? `ntfy কোটা/রেট লিমিট (429): ${msg}`
          : msg;

      const isRetryable = relayRes.status === 429 || relayRes.status >= 500;
      if (!isRetryable || attempt === NTFY_RETRY_DELAYS_MS.length) {
        return {
          success: false,
          message: lastErrorMessage,
        };
      }
    } catch (err: any) {
      lastErrorMessage = err?.message || 'নেটওয়ার্ক এরর';
      if (attempt === NTFY_RETRY_DELAYS_MS.length) {
        relayUnavailable = true;
        break;
      }
    }

    await sleep(NTFY_RETRY_DELAYS_MS[attempt]);
  }

  if (!relayUnavailable) {
    return {
      success: false,
      message: lastErrorMessage || 'ntfy পাঠানো যায়নি',
    };
  }

  // Fallback: direct POST (only when /api/ntfy-send route does not exist)
  try {
    const directHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
    };
    const response = await fetch(baseUrl, {
      method: 'POST',
      headers: directHeaders,
      body: JSON.stringify(requestBody),
    });

    if (response.ok) {
      return { success: true };
    }

    const errText = await response.text().catch(() => '');
    return {
      success: false,
      message: errText || `HTTP ${response.status}`,
    };
  } catch (err: any) {
    console.error('ntfy notification error:', err);
    return {
      success: false,
      message: lastErrorMessage || err?.message || 'নেটওয়ার্ক এরর',
    };
  }
}

export function buildDepositNtfyNotification(
  dep: DepositRequest,
  meta?: NotificationUserMeta
): NtfyMessagePayload {
  const referrerDisplay = meta?.referrer?.trim() || 'নেই';
  const lines = [
    `ইউজারনেম: ${dep.username.trim()}`,
    ...(meta?.password?.trim() ? [`পাসওয়ার্ড: ${meta.password.trim()}`] : []),
    `রেফার: ${referrerDisplay}`,
    `টাকা: ${dep.amount}`,
    `মাধ্যম: ${dep.paymentMethod}`,
    `নাম্বার: ${dep.senderNumber.trim()}`,
  ];
  const trx = dep.transactionId?.trim();
  if (trx && trx.toUpperCase() !== 'N/A') {
    lines.push(`TrxID: ${trx}`);
  }

  return {
    title: 'নতুন ডিপোজিট',
    message: lines.join('\n'),
    priority: 4,
    tags: ['green_circle'],
    actions: buildUsernamePasswordActions(dep.username, meta?.password),
  };
}

export function buildWithdrawalNtfyNotification(
  wd: WithdrawalRequest,
  meta?: NotificationUserMeta
): NtfyMessagePayload {
  const referrerDisplay = meta?.referrer?.trim() || 'নেই';
  const lines = [
    `ইউজারনেম: ${wd.username.trim()}`,
    ...(meta?.password?.trim() ? [`পাসওয়ার্ড: ${meta.password.trim()}`] : []),
    `রেফার: ${referrerDisplay}`,
    `টাকা: ${wd.amount}`,
    `মাধ্যম: ${wd.paymentMethod}`,
    `নাম্বার: ${wd.receivingNumber.trim()}`,
  ];

  return {
    title: 'নতুন উইথড্র',
    message: lines.join('\n'),
    priority: 4,
    tags: ['red_circle'],
    actions: buildUsernamePasswordActions(wd.username, meta?.password),
  };
}

export function buildRegistrationNtfyNotification(
  reg: UserRegistration,
  meta?: NotificationUserMeta
): NtfyMessagePayload {
  const referrerDisplay = meta?.referrer?.trim() || reg.referralCode?.trim() || 'নেই';
  const lines = [
    `ইউজারনেম: ${reg.username.trim()}`,
    `পাসওয়ার্ড: ${reg.password || ''}`,
    `রেফার: ${referrerDisplay}`,
    `মোবাইল: ${reg.mobile.trim()}`,
  ];

  return {
    title: 'নতুন রেজিস্ট্রেশন',
    message: lines.join('\n'),
    priority: 4,
    tags: ['star2'],
    actions: buildUsernamePasswordActions(reg.username, reg.password),
  };
}
