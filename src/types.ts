export type RequestStatus = 'Pending' | 'Processing' | 'Verified' | 'Completed' | 'Rejected';

export interface DepositRequest {
  id: string;
  username: string;
  gamingId?: string;
  amount: number;
  paymentMethod: string;
  senderNumber: string;
  transactionId?: string;
  status: RequestStatus;
  date: string;
  screenshot?: string;
}

export interface WithdrawalRequest {
  id: string;
  username: string;
  gamingId?: string;
  amount: number;
  paymentMethod: string;
  receivingNumber: string;
  status: RequestStatus;
  date: string;
  note?: string;
}

export interface UserRegistration {
  id: string;
  username: string;
  usernameLower?: string;
  password?: string;
  mobile: string;
  referralCode?: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  date: string;
}

export interface VerifiedUser {
  id: string;
  username: string;
  usernameLower: string;
  password?: string;
  note?: string;
  createdAt: string;
}

export interface ReferralCode {
  id: string;
  code: string;
  codeLower: string;
  label?: string;
  isActive: boolean;
  createdAt: string;
}

export interface PaymentSettings {
  paymentMethod: string;
  paymentNumber: string;
  accountType: string;
  minimumDeposit: number;
  maximumDeposit: number;

  // Individual Payment Gateways
  bkashNumber?: string;
  bkashType?: string;
  bkashActive?: boolean;

  nagadNumber?: string;
  nagadType?: string;
  nagadActive?: boolean;

  rocketNumber?: string;
  rocketType?: string;
  rocketActive?: boolean;

  upayNumber?: string;
  upayType?: string;
  upayActive?: boolean;

  bankNumber?: string;
  bankType?: string;
  bankName?: string;
  bankBranch?: string;
  bankAccountName?: string;
  bankActive?: boolean;

  whatsappNumber?: string;
  supportWhatsappNumber?: string;
  telegramBotToken?: string;
  telegramChatId?: string;
  telegramNotificationsEnabled?: boolean;
  googleSheetId?: string;
  googleSheetTitle?: string;
  googleSheetUrl?: string;
  googleSheetAutoSync?: boolean;
  googleSheetLastSyncedAt?: string;
  googleConnectedEmail?: string;
  googleAppsScriptUrl?: string;
  googleAppsScriptEnabled?: boolean;
  instructions: string;
  registrationBannerUrl?: string;
  registrationPageTitle?: string;
  depositBannerUrl?: string;
  depositPageTitle?: string;
  depositNoticeText?: string;
  withdrawBannerUrl?: string;
  withdrawPageTitle?: string;
  withdrawInstructions?: string;
  mainSiteUrl?: string;
  affiliateDomain?: string;
  newsTickerText?: string;
  homeBanners?: string[];
  logoUrl?: string;
  logoVersion?: string;
}

export type TutorialCategory = 'all' | 'register' | 'deposit' | 'withdraw' | 'general';

export interface TutorialVideo {
  id: string;
  title: string;
  category: 'register' | 'deposit' | 'withdraw' | 'general';
  videoUrl: string;
  description?: string;
  order?: number;
  date?: string;
}

export type GamePlacement = 'top_lobby' | 'top_pair' | 'middle_lobby' | 'grid';

export interface ManagedGame {
  id: string;
  nameEn: string;
  provider?: string;
  image: string;
  actionText?: string;
  playUrl?: string;
  placement: GamePlacement;
  showLiveScoreboard?: boolean;
  order?: number;
}

export interface NtfySettings {
  enabled: boolean;
  topic: string;
  serverUrl?: string;
  authToken?: string;
}

export interface AdminAuthRecord {
  username: string;
  usernameLower: string;
  salt: string;
  passwordHash: string;
  algorithm: 'PBKDF2-SHA256';
  iterations: number;
  createdAt: string;
  updatedAt: string;
}

export type AffiliateAgentStatus = 'Pending' | 'Approved' | 'Rejected';

export interface AffiliateAgent {
  id: string;
  agentName: string;
  agentNameLower: string;
  mobile: string;
  preferredCode?: string;
  referralCode?: string;
  referralCodeLower?: string;
  note?: string;
  status: AffiliateAgentStatus;
  salt: string;
  passwordHash: string;
  algorithm: 'PBKDF2-SHA256';
  iterations: number;
  createdAt: string;
  approvedAt?: string;
  updatedAt?: string;
}

