import { DepositRequest, WithdrawalRequest, UserRegistration } from '../types';

export interface TelegramInlineButton {
  text: string;
  copy_text: {
    text: string;
  };
}

export interface TelegramReplyMarkup {
  inline_keyboard: TelegramInlineButton[][];
}

export interface TelegramMessagePayload {
  text: string;
  reply_markup?: TelegramReplyMarkup;
}

export interface NotificationUserMeta {
  referrer?: string;
  password?: string;
}

interface TelegramSendResult {
  success: boolean;
  message?: string;
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function makeCopyBtn(label: string, rawValue?: string | number | null): TelegramInlineButton | null {
  const clean = String(rawValue ?? '').trim();
  if (!clean) return null;
  return {
    text: label,
    copy_text: {
      text: clean.slice(0, 256),
    },
  };
}

function buildUsernamePasswordKeyboard(
  username?: string | null,
  password?: string | null
): TelegramReplyMarkup | undefined {
  const buttons = [
    makeCopyBtn('📋 ইউজারনেম কপি', username),
    makeCopyBtn('📋 পাসওয়ার্ড কপি', password),
  ].filter((btn): btn is TelegramInlineButton => btn !== null);

  return buttons.length > 0 ? { inline_keyboard: [buttons] } : undefined;
}

/**
 * Send a notification message via Telegram Bot API
 */
export async function sendTelegramMessage(
  messageOrText: string | TelegramMessagePayload,
  config?: { botToken?: string; chatId?: string }
): Promise<TelegramSendResult> {
  const botToken = config?.botToken?.trim();
  const chatId = config?.chatId?.trim();

  if (!botToken || !chatId) {
    return { success: false, message: 'টেলিগ্রাম বট টোকেন বা চ্যাট আইডি কনফিগার করা নেই' };
  }

  const payload: TelegramMessagePayload =
    typeof messageOrText === 'string' ? { text: messageOrText } : messageOrText;

  const postToTelegram = async (includeMarkup: boolean) => {
    const url = `https://api.telegram.org/bot${botToken}/sendMessage`;
    const body: Record<string, unknown> = {
      chat_id: chatId,
      text: payload.text,
      parse_mode: 'HTML',
    };
    if (includeMarkup && payload.reply_markup) {
      body.reply_markup = payload.reply_markup;
    }
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
    return response.json();
  };

  try {
    let data = await postToTelegram(Boolean(payload.reply_markup));
    if (!data.ok && payload.reply_markup) {
      // Fallback: retry without inline copy buttons so notification never gets dropped
      data = await postToTelegram(false);
    }
    if (data.ok) {
      return { success: true };
    }
    return { success: false, message: data.description || 'টেলিগ্রাম মেসেজ পাঠাতে ব্যর্থ হয়েছে' };
  } catch (err: any) {
    console.error('Telegram notification error:', err);
    return { success: false, message: err?.message || 'নেটওয়ার্ক এরর' };
  }
}

export function formatDepositTelegramMessage(
  dep: DepositRequest,
  meta?: NotificationUserMeta
): string {
  const referrerDisplay = meta?.referrer?.trim() || 'নেই';
  const lines = [
    `🟢 <b>নতুন ডিপোজিট</b>`,
    `ইউজারনেম: <code>${escapeHtml(dep.username.trim())}</code>`,
  ];
  if (meta?.password?.trim()) {
    lines.push(`পাসওয়ার্ড: <code>${escapeHtml(meta.password.trim())}</code>`);
  }
  lines.push(`রেফার: ${escapeHtml(referrerDisplay)}`);
  lines.push(`টাকা: ${escapeHtml(dep.amount)}`);
  lines.push(`মাধ্যম: ${escapeHtml(dep.paymentMethod)}`);
  lines.push(`নাম্বার: ${escapeHtml(dep.senderNumber.trim())}`);
  const trx = dep.transactionId?.trim();
  if (trx && trx.toUpperCase() !== 'N/A') {
    lines.push(`TrxID: ${escapeHtml(trx)}`);
  }
  return lines.join('\n');
}

export function buildDepositTelegramNotification(
  dep: DepositRequest,
  meta?: NotificationUserMeta
): TelegramMessagePayload {
  return {
    text: formatDepositTelegramMessage(dep, meta),
    reply_markup: buildUsernamePasswordKeyboard(dep.username, meta?.password),
  };
}

export function formatWithdrawalTelegramMessage(
  wd: WithdrawalRequest,
  meta?: NotificationUserMeta
): string {
  const referrerDisplay = meta?.referrer?.trim() || 'নেই';
  const lines = [
    `🔴 <b>নতুন উইথড্র</b>`,
    `ইউজারনেম: <code>${escapeHtml(wd.username.trim())}</code>`,
  ];
  if (meta?.password?.trim()) {
    lines.push(`পাসওয়ার্ড: <code>${escapeHtml(meta.password.trim())}</code>`);
  }
  lines.push(`রেফার: ${escapeHtml(referrerDisplay)}`);
  lines.push(`টাকা: ${escapeHtml(wd.amount)}`);
  lines.push(`মাধ্যম: ${escapeHtml(wd.paymentMethod)}`);
  lines.push(`নাম্বার: ${escapeHtml(wd.receivingNumber.trim())}`);
  return lines.join('\n');
}

export function buildWithdrawalTelegramNotification(
  wd: WithdrawalRequest,
  meta?: NotificationUserMeta
): TelegramMessagePayload {
  return {
    text: formatWithdrawalTelegramMessage(wd, meta),
    reply_markup: buildUsernamePasswordKeyboard(wd.username, meta?.password),
  };
}

export function formatRegistrationTelegramMessage(
  reg: UserRegistration,
  meta?: NotificationUserMeta
): string {
  const referrerDisplay = meta?.referrer?.trim() || reg.referralCode?.trim() || 'নেই';
  return [
    `🌟 <b>নতুন রেজিস্ট্রেশন</b>`,
    `ইউজারনেম: <code>${escapeHtml(reg.username.trim())}</code>`,
    `পাসওয়ার্ড: <code>${escapeHtml(reg.password || '')}</code>`,
    `রেফার: ${escapeHtml(referrerDisplay)}`,
    `মোবাইল: ${escapeHtml(reg.mobile.trim())}`,
  ].join('\n');
}

export function buildRegistrationTelegramNotification(
  reg: UserRegistration,
  meta?: NotificationUserMeta
): TelegramMessagePayload {
  return {
    text: formatRegistrationTelegramMessage(reg, meta),
    reply_markup: buildUsernamePasswordKeyboard(reg.username, reg.password),
  };
}
