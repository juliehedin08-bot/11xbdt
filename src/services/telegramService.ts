import { DepositRequest, WithdrawalRequest, UserRegistration, PaymentSettings } from '../types';

interface TelegramSendResult {
  success: boolean;
  message?: string;
}

/**
 * Send a notification message via Telegram Bot API
 */
export async function sendTelegramMessage(
  text: string, 
  config?: { botToken?: string; chatId?: string }
): Promise<TelegramSendResult> {
  const botToken = config?.botToken?.trim();
  const chatId = config?.chatId?.trim();

  if (!botToken || !chatId) {
    return { success: false, message: 'টেলিগ্রাম বট টোকেন বা চ্যাট আইডি কনফিগার করা নেই' };
  }

  try {
    const url = `https://api.telegram.org/bot${botToken}/sendMessage`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        chat_id: chatId,
        text: text,
        parse_mode: 'HTML',
      }),
    });

    const data = await response.json();
    if (data.ok) {
      return { success: true };
    } else {
      return { success: false, message: data.description || 'টেলিগ্রাম মেসেজ পাঠাতে ব্যর্থ হয়েছে' };
    }
  } catch (err: any) {
    console.error('Telegram notification error:', err);
    return { success: false, message: err?.message || 'নেটওয়ার্ক এরর' };
  }
}

export function formatDepositTelegramMessage(dep: DepositRequest): string {
  const formattedDate = new Date(dep.date).toLocaleString('bn-BD', { timeZone: 'Asia/Dhaka' });
  return `🟢 <b>নতুন ডিপোজিট অনুরোধ (MASTERBDT)</b>
━━━━━━━━━━━━━━━━━━━━
🆔 <b>রিকোয়েস্ট আইডি:</b> <code>${dep.id}</code>
👤 <b>ইউজারনেম:</b> ${dep.username}
💵 <b>পরিমাণ:</b> ৳${dep.amount}
💳 <b>পেমেন্ট মাধ্যম:</b> ${dep.paymentMethod}
📱 <b>সেন্ডার নাম্বার:</b> <code>${dep.senderNumber}</code>
🧾 <b>TrxID:</b> <code>${dep.transactionId || 'N/A'}</code>
⏰ <b>সময়:</b> ${formattedDate}
━━━━━━━━━━━━━━━━━━━━
<i>(MASTERBDT গেমিং পোর্টাল থেকে প্রেরিত)</i>`;
}

export function formatWithdrawalTelegramMessage(wd: WithdrawalRequest): string {
  const formattedDate = new Date(wd.date).toLocaleString('bn-BD', { timeZone: 'Asia/Dhaka' });
  return `🔴 <b>নতুন উত্তোলন (উইথড্র) অনুরোধ (MASTERBDT)</b>
━━━━━━━━━━━━━━━━━━━━
🆔 <b>রিকোয়েস্ট আইডি:</b> <code>${wd.id}</code>
👤 <b>ইউজারনেম:</b> ${wd.username}
💵 <b>পরিমাণ:</b> ৳${wd.amount}
💳 <b>পেমেন্ট মাধ্যম:</b> ${wd.paymentMethod}
📱 <b>রিসিভিং নাম্বার:</b> <code>${wd.receivingNumber}</code>
⏰ <b>সময়:</b> ${formattedDate}
━━━━━━━━━━━━━━━━━━━━
<i>(MASTERBDT গেমিং পোর্টাল থেকে প্রেরিত)</i>`;
}

export function formatRegistrationTelegramMessage(reg: UserRegistration): string {
  const formattedDate = new Date(reg.date).toLocaleString('bn-BD', { timeZone: 'Asia/Dhaka' });
  return `🌟 <b>নতুন রেজিস্ট্রেশন অনুরোধ (MASTERBDT)</b>
━━━━━━━━━━━━━━━━━━━━
🆔 <b>রেজিস্ট্রেশন আইডি:</b> <code>${reg.id}</code>
👤 <b>ইউজারনেম:</b> ${reg.username}
📱 <b>মোবাইল নম্বর:</b> <code>${reg.mobile}</code>
🔑 <b>পাসওয়ার্ড:</b> <code>${reg.password || 'N/A'}</code>
🎟️ <b>রেফারেল কোড:</b> ${reg.referralCode || 'নেই'}
⏰ <b>সময়:</b> ${formattedDate}
━━━━━━━━━━━━━━━━━━━━
<i>(MASTERBDT গেমিং পোর্টাল থেকে প্রেরিত)</i>`;
}
