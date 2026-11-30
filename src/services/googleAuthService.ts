import { getAuth, signInWithPopup, GoogleAuthProvider, onAuthStateChanged, User } from 'firebase/auth';
import { getActiveFirebaseApp } from '../lib/firebase';

export const SCOPES = ['https://www.googleapis.com/auth/spreadsheets'];

const getAuthInstance = () => getAuth(getActiveFirebaseApp());

// Flag to indicate if we are in the middle of a sign-in flow
let isSigningIn = false;
// Cache the access token strictly in memory (never localStorage/sessionStorage)
let cachedAccessToken: string | null = null;

export const initGoogleAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: (user: User | null) => void
) => {
  return onAuthStateChanged(getAuthInstance(), (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        if (onAuthFailure) onAuthFailure(user);
      }
    } else {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure(null);
    }
  });
};

export const googleSignIn = async (
  emailHint?: string,
  forceSelectAccount = false
): Promise<{ user: User; accessToken: string }> => {
  try {
    isSigningIn = true;
    const auth = getAuthInstance();

    const provider = new GoogleAuthProvider();
    SCOPES.forEach((scope) => provider.addScope(scope));

    const cleanHint = emailHint?.trim() || auth.currentUser?.email || '';
    const customParams: Record<string, string> = {
      include_granted_scopes: 'true',
    };

    if (cleanHint && cleanHint.includes('@')) {
      customParams.login_hint = cleanHint;
    }

    if (forceSelectAccount || !cleanHint) {
      customParams.prompt = 'select_account';
    }

    provider.setCustomParameters(customParams);

    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Google Sheets অ্যাক্সেস টোকেন পাওয়া যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।');
    }

    // Verify that the granted token actually includes the spreadsheets scope
    try {
      const tokenInfoRes = await fetch(
        `https://www.googleapis.com/oauth2/v3/tokeninfo?access_token=${encodeURIComponent(credential.accessToken)}`
      );
      if (tokenInfoRes.ok) {
        const info = await tokenInfoRes.json();
        const grantedScope = String(info?.scope || '');
        if (!grantedScope.includes('spreadsheets')) {
          cachedAccessToken = null;
          throw new Error(
            'Google লগইনের সময় "Google Sheets" পারমিশন বক্সে টিক (✓) দেওয়া হয়নি। অনুগ্রহ করে আবার Sign in করে পারমিশন বক্সে টিক দিয়ে Continue করুন।'
          );
        }
      }
    } catch (verifyErr: any) {
      if (verifyErr?.message?.includes('পারমিশন')) {
        throw verifyErr;
      }
    }

    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error) {
    console.error('Google Sign-In error:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

export const getGoogleAccessToken = (): string | null => {
  return cachedAccessToken;
};

export const clearCachedGoogleToken = () => {
  cachedAccessToken = null;
};

export const googleSignOut = async () => {
  await getAuthInstance().signOut();
  cachedAccessToken = null;
};
