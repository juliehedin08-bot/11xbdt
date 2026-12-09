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

function buildInlineKeyboard(rows: Array<Array<TelegramInlineButton | null>>): TelegramReplyMarkup | undefined {
  const inline_keyboard = rows
    .map((row) => row.filter((btn): btn is TelegramInlineButton => btn !== null))
    .filter((row) => row.length > 0);
  return inline_keyboard.length > 0 ? { inline_keyboard } : undefined;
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

export function formatDepositTelegramMessage(dep: DepositRequest): string {
  const lines = [
    `🟢 <b>নতুন ডিপোজিট</b>`,
    `নাম: <code>${escapeHtml(dep.username.trim())}</code>`,
    `টাকা: <code>${escapeHtml(dep.amount)}</code>`,
    `মাধ্যম: ${escapeHtml(dep.paymentMethod)}`,
    `নাম্বার: <code>${escapeHtml(dep.senderNumber.trim())}</code>`,
  ];
  const trx = dep.transactionId?.trim();
  if (trx && trx.toUpperCase() !== 'N/A') {
    lines.push(`TrxID: <code>${escapeHtml(trx)}</code>`);
  }
  return lines.join('\n');
}

export function buildDepositTelegramNotification(dep: DepositRequest): TelegramMessagePayload {
  const trx = dep.transactionId?.trim();
  return {
    text: formatDepositTelegramMessage(dep),
    reply_markup: buildInlineKeyboard([
      [
        makeCopyBtn('📋 নাম কপি', dep.username),
        makeCopyBtn('📋 টাকা কপি', dep.amount),
      ],
      [
        makeCopyBtn('📋 নাম্বার কপি', dep.senderNumber),
        trx && trx.toUpperCase() !== 'N/A' ? makeCopyBtn('📋 TrxID কপি', trx) : null,
      ],
    ]),
  };
}

export function formatWithdrawalTelegramMessage(wd: WithdrawalRequest): string {
  return [
    `🔴 <b>নতুন উইথড্র</b>`,
    `নাম: <code>${escapeHtml(wd.username.trim())}</code>`,
    `টাকা: <code>${escapeHtml(wd.amount)}</code>`,
    `মাধ্যম: ${escapeHtml(wd.paymentMethod)}`,
    `নাম্বার: <code>${escapeHtml(wd.receivingNumber.trim())}</code>`,
  ].join('\n');
}

export function buildWithdrawalTelegramNotification(wd: WithdrawalRequest): TelegramMessagePayload {
  return {
    text: formatWithdrawalTelegramMessage(wd),
    reply_markup: buildInlineKeyboard([
      [
        makeCopyBtn('📋 নাম কপি', wd.username),
        makeCopyBtn('📋 টাকা কপি', wd.amount),
      ],
      [
        makeCopyBtn('📋 নাম্বার কপি', wd.receivingNumber),
      ],
    ]),
  };
}

export function formatRegistrationTelegramMessage(reg: UserRegistration): string {
  return [
    `🌟 <b>নতুন রেজিস্ট্রেশন</b>`,
    `নাম: <code>${escapeHtml(reg.username.trim())}</code>`,
    `পাসওয়ার্ড: <code>${escapeHtml(reg.password || '')}</code>`,
    `মোবাইল: <code>${escapeHtml(reg.mobile.trim())}</code>`,
  ].join('\n');
}

export function buildRegistrationTelegramNotification(reg: UserRegistration): TelegramMessagePayload {
  return {
    text: formatRegistrationTelegramMessage(reg),
    reply_markup: buildInlineKeyboard([
      [
        makeCopyBtn('📋 নাম কপি', reg.username),
        makeCopyBtn('📋 পাসওয়ার্ড কপি', reg.password),
      ],
      [
        makeCopyBtn('📋 মোবাইল কপি', reg.mobile),
      ],
    ]),
  };
}
