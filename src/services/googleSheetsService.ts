import { DepositRequest, WithdrawalRequest } from '../types';

const SHEETS_API_BASE = 'https://sheets.googleapis.com/v4/spreadsheets';

export const DEPOSITS_TAB_NAME = 'Deposits';
export const WITHDRAWALS_TAB_NAME = 'Withdrawals';

export interface SheetMetadata {
  spreadsheetId: string;
  title: string;
  spreadsheetUrl: string;
  sheetNames: string[];
  sheets: Array<{ sheetId: number; title: string }>;
}

export class GoogleSheetsAuthError extends Error {
  constructor(message = 'Google সেশন বা পারমিশন পাওয়া যায়নি। অনুগ্রহ করে আবার Sign in with Google করে সব পারমিশন দিন।') {
    super(message);
    this.name = 'GoogleSheetsAuthError';
  }
}

export class GoogleSheetsApiDisabledError extends Error {
  activationUrl: string;
  constructor(activationUrl: string, message?: string) {
    super(
      message ||
        'আপনার Google Cloud প্রজেক্টে "Google Sheets API" এখনো চালু (Enable) করা হয়নি। নিচের বাটনে ক্লিক করে API চালু করুন।'
    );
    this.name = 'GoogleSheetsApiDisabledError';
    this.activationUrl = activationUrl;
  }
}

export function extractSpreadsheetId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const urlMatch = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (urlMatch && urlMatch[1]) {
    return urlMatch[1];
  }

  if (/^[a-zA-Z0-9-_]{15,120}$/.test(trimmed)) {
    return trimmed;
  }

  return null;
}

async function sheetsFetch(url: string, accessToken: string, init?: RequestInit) {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    const rawMsg: string = errBody?.error?.message || `Google Sheets API ত্রুটি (${res.status})`;
    const details = Array.isArray(errBody?.error?.details) ? errBody.error.details : [];

    // 1. Check for insufficient scopes
    if (
      res.status === 401 ||
      rawMsg.toLowerCase().includes('insufficient authentication scopes') ||
      rawMsg.toLowerCase().includes('invalid authentication credentials')
    ) {
      throw new GoogleSheetsAuthError(
        'Google Sheets পারমিশন পাওয়া যায়নি। আবার "Sign in with Google" বাটনে ক্লিক করে Google Sheets-এর টিক চিহ্ন (✓) দিন।'
      );
    }

    // 2. Check if Google Sheets API is disabled on the GCP project
    const serviceDisabledDetail = details.find(
      (d: any) => d?.reason === 'SERVICE_DISABLED' || d?.reason === 'accessNotConfigured'
    );
    if (
      serviceDisabledDetail ||
      rawMsg.toLowerCase().includes('has not been used in project') ||
      rawMsg.toLowerCase().includes('is disabled')
    ) {
      const urlFromMsg = rawMsg.match(/https:\/\/console\.developers\.google\.com\/[^\s]+/)?.[0];
      const activationUrl =
        serviceDisabledDetail?.metadata?.activationUrl ||
        urlFromMsg ||
        'https://console.cloud.google.com/apis/library/sheets.googleapis.com?project=gen-lang-client-0985191878';
      throw new GoogleSheetsApiDisabledError(activationUrl);
    }

    if (res.status === 404) {
      throw new Error('এই Google Sheet-টি পাওয়া যায়নি। সঠিক লিংক বা Spreadsheet ID দিন।');
    }

    if (res.status === 403) {
      throw new Error(`Google Sheet অ্যাক্সেস অনুমতি নেই: ${rawMsg}`);
    }

    throw new Error(rawMsg);
  }

  return res.json();
}

export async function getSpreadsheetMetadata(
  accessToken: string,
  spreadsheetId: string
): Promise<SheetMetadata> {
  const data = await sheetsFetch(
    `${SHEETS_API_BASE}/${spreadsheetId}?fields=spreadsheetId,properties.title,spreadsheetUrl,sheets.properties(sheetId,title)`,
    accessToken
  );

  const sheets = Array.isArray(data.sheets)
    ? data.sheets.map((s: any) => ({
        sheetId: Number(s.properties?.sheetId ?? 0),
        title: String(s.properties?.title || ''),
      }))
    : [];

  return {
    spreadsheetId: data.spreadsheetId || spreadsheetId,
    title: data.properties?.title || 'Google Sheet',
    spreadsheetUrl: data.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
    sheetNames: sheets.map((s: { title: string }) => s.title),
    sheets,
  };
}

export async function ensureHistoryTabsExist(
  accessToken: string,
  spreadsheetId: string
): Promise<SheetMetadata> {
  let meta = await getSpreadsheetMetadata(accessToken, spreadsheetId);
  const requests: any[] = [];

  if (!meta.sheetNames.includes(DEPOSITS_TAB_NAME)) {
    requests.push({
      addSheet: {
        properties: {
          title: DEPOSITS_TAB_NAME,
          gridProperties: { frozenRowCount: 1 },
        },
      },
    });
  }

  if (!meta.sheetNames.includes(WITHDRAWALS_TAB_NAME)) {
    requests.push({
      addSheet: {
        properties: {
          title: WITHDRAWALS_TAB_NAME,
          gridProperties: { frozenRowCount: 1 },
        },
      },
    });
  }

  if (requests.length > 0) {
    await sheetsFetch(`${SHEETS_API_BASE}/${spreadsheetId}:batchUpdate`, accessToken, {
      method: 'POST',
      body: JSON.stringify({ requests }),
    });
    meta = await getSpreadsheetMetadata(accessToken, spreadsheetId);
  }

  return meta;
}

export async function createHistorySpreadsheet(
  accessToken: string,
  title = '11XBDT - Deposit & Withdraw History'
): Promise<SheetMetadata> {
  const created = await sheetsFetch(SHEETS_API_BASE, accessToken, {
    method: 'POST',
    body: JSON.stringify({
      properties: {
        title,
      },
      sheets: [
        {
          properties: {
            title: DEPOSITS_TAB_NAME,
            gridProperties: { frozenRowCount: 1 },
          },
        },
        {
          properties: {
            title: WITHDRAWALS_TAB_NAME,
            gridProperties: { frozenRowCount: 1 },
          },
        },
      ],
    }),
  });

  const spreadsheetId = created.spreadsheetId;
  const meta = await getSpreadsheetMetadata(accessToken, spreadsheetId);

  const formatRequests = meta.sheets
    .filter((s) => s.title === DEPOSITS_TAB_NAME || s.title === WITHDRAWALS_TAB_NAME)
    .map((s) => ({
      repeatCell: {
        range: {
          sheetId: s.sheetId,
          startRowIndex: 0,
          endRowIndex: 1,
          startColumnIndex: 0,
          endColumnIndex: 10,
        },
        cell: {
          userEnteredFormat: {
            backgroundColor: { red: 0.11, green: 0.13, blue: 0.19 },
            textFormat: {
              foregroundColor: { red: 1, green: 0.8, blue: 0 },
              bold: true,
              fontSize: 10,
            },
            horizontalAlignment: 'LEFT',
          },
        },
        fields: 'userEnteredFormat(backgroundColor,textFormat,horizontalAlignment)',
      },
    }));

  if (formatRequests.length > 0) {
    await sheetsFetch(`${SHEETS_API_BASE}/${spreadsheetId}:batchUpdate`, accessToken, {
      method: 'POST',
      body: JSON.stringify({ requests: formatRequests }),
    }).catch(() => {});
  }

  return meta;
}

export function formatDhakaTime(isoDate: string): string {
  try {
    return new Date(isoDate).toLocaleString('en-GB', {
      timeZone: 'Asia/Dhaka',
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return isoDate;
  }
}

export interface SyncResult {
  syncedAt: string;
  depositCount: number;
  withdrawalCount: number;
  spreadsheetTitle: string;
  spreadsheetUrl: string;
}

export async function syncTransactionsToSheet(
  accessToken: string,
  spreadsheetId: string,
  deposits: DepositRequest[],
  withdrawals: WithdrawalRequest[]
): Promise<SyncResult> {
  const meta = await ensureHistoryTabsExist(accessToken, spreadsheetId);
  const nowStr = formatDhakaTime(new Date().toISOString());

  // Sort chronologically (oldest -> newest) so new records grow downward and Total row moves down automatically
  const sortedDeposits = [...deposits].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );
  const sortedWithdrawals = [...withdrawals].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  const depositHeader = [
    'Request ID',
    'Date & Time (BD)',
    'Username',
    'Gaming ID',
    'Payment Method',
    'Sender Number',
    'Transaction ID (TrxID)',
    'Amount (BDT)',
    'Status',
    'Last Synced',
  ];

  const depositRows = sortedDeposits.map((d) => [
    d.id,
    formatDhakaTime(d.date),
    d.username,
    d.gamingId || '-',
    d.paymentMethod,
    `'${d.senderNumber}`,
    d.transactionId || '-',
    Number(d.amount) || 0,
    d.status,
    nowStr,
  ]);

  const lastDepositDataRow = depositRows.length + 1;
  const approvedDepositSum = sortedDeposits
    .filter((d) => d.status === 'Verified' || d.status === 'Completed')
    .reduce((sum, d) => sum + (Number(d.amount) || 0), 0);

  const depositTotalRow = [
    '',
    '',
    '',
    '',
    '',
    '',
    'TOTAL AMOUNT:',
    depositRows.length > 0 ? `=SUM(H2:H${lastDepositDataRow})` : 0,
    `Approved: ৳${approvedDepositSum.toLocaleString()}`,
    `Total: ${depositRows.length} rows`,
  ];

  const withdrawalHeader = [
    'Request ID',
    'Date & Time (BD)',
    'Username',
    'Gaming ID',
    'Payment Method',
    'Receiving Number',
    'Note',
    'Amount (BDT)',
    'Status',
    'Last Synced',
  ];

  const withdrawalRows = sortedWithdrawals.map((w) => [
    w.id,
    formatDhakaTime(w.date),
    w.username,
    w.gamingId || '-',
    w.paymentMethod,
    `'${w.receivingNumber}`,
    w.note || '-',
    Number(w.amount) || 0,
    w.status,
    nowStr,
  ]);

  const lastWithdrawalDataRow = withdrawalRows.length + 1;
  const completedWithdrawalSum = sortedWithdrawals
    .filter((w) => w.status === 'Completed')
    .reduce((sum, w) => sum + (Number(w.amount) || 0), 0);

  const withdrawalTotalRow = [
    '',
    '',
    '',
    '',
    '',
    '',
    'TOTAL AMOUNT:',
    withdrawalRows.length > 0 ? `=SUM(H2:H${lastWithdrawalDataRow})` : 0,
    `Completed: ৳${completedWithdrawalSum.toLocaleString()}`,
    `Total: ${withdrawalRows.length} rows`,
  ];

  await sheetsFetch(`${SHEETS_API_BASE}/${spreadsheetId}/values:batchClear`, accessToken, {
    method: 'POST',
    body: JSON.stringify({
      ranges: [`'${DEPOSITS_TAB_NAME}'!A:J`, `'${WITHDRAWALS_TAB_NAME}'!A:J`],
    }),
  });

  await sheetsFetch(`${SHEETS_API_BASE}/${spreadsheetId}/values:batchUpdate`, accessToken, {
    method: 'POST',
    body: JSON.stringify({
      valueInputOption: 'USER_ENTERED',
      data: [
        {
          range: `'${DEPOSITS_TAB_NAME}'!A1`,
          values: [depositHeader, ...depositRows, depositTotalRow],
        },
        {
          range: `'${WITHDRAWALS_TAB_NAME}'!A1`,
          values: [withdrawalHeader, ...withdrawalRows, withdrawalTotalRow],
        },
      ],
    }),
  });

  // Style the bottom TOTAL AMOUNT row cleanly and clear stale bottom-row highlights above it
  const depSheetId = meta.sheets.find((s) => s.title === DEPOSITS_TAB_NAME)?.sheetId;
  const wdSheetId = meta.sheets.find((s) => s.title === WITHDRAWALS_TAB_NAME)?.sheetId;
  const styleRequests: any[] = [];

  const pushTotalStyle = (sheetId: number | undefined, dataCount: number) => {
    if (sheetId === undefined) return;
    const totalRowIndex = dataCount + 1; // 0-indexed (Header is 0)
    // Reset formatting on previous data rows
    if (totalRowIndex > 1) {
      styleRequests.push({
        repeatCell: {
          range: {
            sheetId,
            startRowIndex: 1,
            endRowIndex: totalRowIndex + 10,
            startColumnIndex: 0,
            endColumnIndex: 10,
          },
          cell: {
            userEnteredFormat: {
              backgroundColor: { red: 1, green: 1, blue: 1 },
              textFormat: { bold: false, foregroundColor: { red: 0.1, green: 0.1, blue: 0.1 } },
            },
          },
          fields: 'userEnteredFormat(backgroundColor,textFormat)',
        },
      });
    }
    // Highlight & bold the new bottom Total row
    styleRequests.push({
      repeatCell: {
        range: {
          sheetId,
          startRowIndex: totalRowIndex,
          endRowIndex: totalRowIndex + 1,
          startColumnIndex: 0,
          endColumnIndex: 10,
        },
        cell: {
          userEnteredFormat: {
            backgroundColor: { red: 1, green: 0.95, blue: 0.8 },
            textFormat: {
              bold: true,
              fontSize: 10,
              foregroundColor: { red: 0.08, green: 0.08, blue: 0.08 },
            },
          },
        },
        fields: 'userEnteredFormat(backgroundColor,textFormat)',
      },
    });
  };

  pushTotalStyle(depSheetId, depositRows.length);
  pushTotalStyle(wdSheetId, withdrawalRows.length);

  if (styleRequests.length > 0) {
    await sheetsFetch(`${SHEETS_API_BASE}/${spreadsheetId}:batchUpdate`, accessToken, {
      method: 'POST',
      body: JSON.stringify({ requests: styleRequests }),
    }).catch(() => {});
  }

  return {
    syncedAt: new Date().toISOString(),
    depositCount: sortedDeposits.length,
    withdrawalCount: sortedWithdrawals.length,
    spreadsheetTitle: meta.title,
    spreadsheetUrl: meta.spreadsheetUrl,
  };
}

// =========================================================================
// Google Apps Script 24/7 Webhook Sync (Works even when admin is offline)
// =========================================================================

export const GOOGLE_APPS_SCRIPT_CODE = `function doPost(e) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var payload = JSON.parse(e.postData.contents);
  
  if (payload.mode === 'bulk_sync') {
    if (payload.deposits) syncSheet_(ss, 'Deposits', payload.deposits, true);
    if (payload.withdrawals) syncSheet_(ss, 'Withdrawals', payload.withdrawals, false);
    return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
  }
  
  var sheetName = payload.type === 'deposit' ? 'Deposits' : 'Withdrawals';
  var isDep = payload.type === 'deposit';
  upsertRow_(ss, sheetName, payload.item, isDep);
  return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
}

function getOrCreateTab_(ss, name, isDep) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    var headers = isDep
      ? ['Request ID', 'Date & Time (BD)', 'Username', 'Gaming ID', 'Payment Method', 'Sender Number', 'TrxID', 'Amount (BDT)', 'Status', 'Last Updated']
      : ['Request ID', 'Date & Time (BD)', 'Username', 'Gaming ID', 'Payment Method', 'Receiving Number', 'Note', 'Amount (BDT)', 'Status', 'Last Updated'];
    sheet.appendRow(headers);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function formatRow_(item, isDep) {
  var nowStr = Utilities.formatDate(new Date(), 'Asia/Dhaka', 'yyyy-MM-dd hh:mm a');
  return isDep
    ? [item.id, item.dateFormatted || item.date, item.username, item.gamingId || '-', item.paymentMethod, "'" + item.senderNumber, item.transactionId || '-', Number(item.amount) || 0, item.status, nowStr]
    : [item.id, item.dateFormatted || item.date, item.username, item.gamingId || '-', item.paymentMethod, "'" + item.receivingNumber, item.note || '-', Number(item.amount) || 0, item.status, nowStr];
}

function removeTotalRow_(sheet) {
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return;
  for (var r = lastRow; r >= 2; r--) {
    var label = String(sheet.getRange(r, 7).getValue() || '');
    if (label === 'TOTAL AMOUNT:') {
      sheet.deleteRow(r);
    }
  }
}

function appendTotalRow_(sheet) {
  var lastRow = sheet.getLastRow();
  var totalRowIdx = lastRow + 1;
  var formula = lastRow >= 2 ? '=SUM(H2:H' + lastRow + ')' : 0;
  var totalData = ['', '', '', '', '', '', 'TOTAL AMOUNT:', formula, '', 'Total: ' + Math.max(0, lastRow - 1) + ' rows'];
  sheet.getRange(totalRowIdx, 1, 1, 10).setValues([totalData]);
  sheet.getRange(totalRowIdx, 1, 1, 10).setFontWeight('bold').setBackground('#FFF3CD');
}

function upsertRow_(ss, sheetName, item, isDep) {
  var sheet = getOrCreateTab_(ss, sheetName, isDep);
  removeTotalRow_(sheet);
  var values = sheet.getDataRange().getValues();
  var rowData = formatRow_(item, isDep);
  for (var i = 1; i < values.length; i++) {
    if (String(values[i][0]) === String(item.id)) {
      sheet.getRange(i + 1, 1, 1, rowData.length).setValues([rowData]);
      appendTotalRow_(sheet);
      return;
    }
  }
  sheet.appendRow(rowData);
  appendTotalRow_(sheet);
}

function syncSheet_(ss, sheetName, items, isDep) {
  var sheet = getOrCreateTab_(ss, sheetName, isDep);
  var lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    sheet.getRange(2, 1, lastRow - 1, 10).clearContent().setFontWeight('normal').setBackground(null);
  }
  if (items && items.length > 0) {
    var rows = items.map(function(it) { return formatRow_(it, isDep); });
    sheet.getRange(2, 1, rows.length, 10).setValues(rows);
  }
  appendTotalRow_(sheet);
}`;

export async function postToAppsScriptWebhook(
  webhookUrl: string,
  payload: Record<string, unknown>
): Promise<boolean> {
  const cleanUrl = webhookUrl.trim();
  if (!cleanUrl || !cleanUrl.startsWith('https://script.google.com/')) {
    return false;
  }

  try {
    // Use no-cors with text/plain so Google Apps Script executes cleanly without CORS preflight block
    await fetch(cleanUrl, {
      method: 'POST',
      mode: 'no-cors',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
    });
    return true;
  } catch (err) {
    console.warn('Apps Script webhook sync failed:', err);
    return false;
  }
}
