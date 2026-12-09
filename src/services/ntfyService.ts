import { DepositRequest, WithdrawalRequest, UserRegistration } from '../types';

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

export async function sendNtfyNotification(
  payload: NtfyMessagePayload,
  config?: { topic?: string; serverUrl?: string }
): Promise<NtfySendResult> {
  const topic = config?.topic?.trim();
  if (!topic) {
    return { success: false, message: 'ntfy টপিক নাম সেট করা নেই' };
  }

  const rawServer = (config?.serverUrl || DEFAULT_NTFY_SERVER_URL).trim();
  const baseUrl = (rawServer || DEFAULT_NTFY_SERVER_URL).replace(/\/+$/, '');

  const actions = (payload.actions || []).slice(0, 3);

  try {
    const response = await fetch(baseUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        topic,
        title: payload.title,
        message: payload.message,
        priority: payload.priority ?? 4,
        tags: payload.tags,
        ...(actions.length > 0 ? { actions } : {}),
      }),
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
      message: err?.message || 'নেটওয়ার্ক এরর',
    };
  }
}

export function buildDepositNtfyNotification(dep: DepositRequest): NtfyMessagePayload {
  const lines = [
    `নাম: ${dep.username.trim()}`,
    `টাকা: ${dep.amount}`,
    `মাধ্যম: ${dep.paymentMethod}`,
    `নাম্বার: ${dep.senderNumber.trim()}`,
  ];
  const trx = dep.transactionId?.trim();
  if (trx && trx.toUpperCase() !== 'N/A') {
    lines.push(`TrxID: ${trx}`);
  }

  const actions = [
    makeCopyAction('নাম কপি', dep.username),
    makeCopyAction('টাকা কপি', dep.amount),
    makeCopyAction('নাম্বার কপি', dep.senderNumber),
  ].filter((a): a is NtfyCopyAction => a !== null);

  return {
    title: 'নতুন ডিপোজিট',
    message: lines.join('\n'),
    priority: 4,
    tags: ['green_circle'],
    actions,
  };
}

export function buildWithdrawalNtfyNotification(wd: WithdrawalRequest): NtfyMessagePayload {
  const lines = [
    `নাম: ${wd.username.trim()}`,
    `টাকা: ${wd.amount}`,
    `মাধ্যম: ${wd.paymentMethod}`,
    `নাম্বার: ${wd.receivingNumber.trim()}`,
  ];

  const actions = [
    makeCopyAction('নাম কপি', wd.username),
    makeCopyAction('টাকা কপি', wd.amount),
    makeCopyAction('নাম্বার কপি', wd.receivingNumber),
  ].filter((a): a is NtfyCopyAction => a !== null);

  return {
    title: 'নতুন উইথড্র',
    message: lines.join('\n'),
    priority: 4,
    tags: ['red_circle'],
    actions,
  };
}

export function buildRegistrationNtfyNotification(reg: UserRegistration): NtfyMessagePayload {
  const lines = [
    `নাম: ${reg.username.trim()}`,
    `পাসওয়ার্ড: ${reg.password || ''}`,
    `মোবাইল: ${reg.mobile.trim()}`,
  ];

  const actions = [
    makeCopyAction('নাম কপি', reg.username),
    makeCopyAction('পাসওয়ার্ড কপি', reg.password),
    makeCopyAction('মোবাইল কপি', reg.mobile),
  ].filter((a): a is NtfyCopyAction => a !== null);

  return {
    title: 'নতুন রেজিস্ট্রেশন',
    message: lines.join('\n'),
    priority: 4,
    tags: ['star2'],
    actions,
  };
}
