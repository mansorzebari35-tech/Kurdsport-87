import {
  FacebookAuthProvider,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';

export interface AuthContextValue {
  user: User | null;
  displayName: string;
  authReady: boolean;
  busy: boolean;
  authError: string | null;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<boolean>;
  signInWithFacebook: () => Promise<boolean>;
  updateDisplayName: (nextName: string) => Promise<boolean>;
  signOutUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function friendlyAuthError(err: unknown, provider: 'google' | 'facebook'): string {
  const code = (err as { code?: string })?.code || '';
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'پەنجەرەی چوونەژوورەوە داخرا.';
  }
  if (code === 'auth/popup-blocked') {
    return 'وێبگەڕەکەت پەنجەرەی چوونەژوورەوەی بلۆک کرد. تکایە ڕێگەی پێبدە و دووبارە هەوڵبدە.';
  }
  if (code === 'auth/operation-not-allowed') {
    return provider === 'facebook'
      ? 'چوونەژوورەوە بە فەیسبووک هێشتا لە Firebase Console چالاک نەکراوە. تکایە لە بەشی Authentication → Sign-in method فەیسبووک چالاک بکە، یان بە گووگڵ/جیمەیڵ بچۆ ژوورەوە.'
      : 'چوونەژوورەوە بە گووگڵ هێشتا لە Firebase Console چالاک نەکراوە.';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'ئەم دۆمەینە هێشتا لە لیستی دۆمەینە ڕێگەپێدراوەکانی Firebase زیاد نەکراوە.';
  }
  if (code === 'auth/account-exists-with-different-credential') {
    return 'ئەم ئیمەیڵە پێشتر بە ڕێگایەکی تر تۆمارکراوە. تکایە بە هەمان ڕێگا بچۆ ژوورەوە.';
  }
  return 'چوونەژوورەوە سەرکەوتوو نەبوو. تکایە دووبارە هەوڵبدە.';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [displayName, setDisplayName] = useState<string>('');
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [busy, setBusy] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const profileSyncInFlightRef = useRef<Map<string, Promise<void>>>(new Map());

  const syncUserProfileDoc = useCallback(async (u: User, preferredName?: string) => {
    const existingSync = profileSyncInFlightRef.current.get(u.uid);
    if (existingSync && !preferredName) {
      return existingSync;
    }

    const work: Promise<void> = (async () => {
      const path = `users/${u.uid}`;
      const safePreferred = (preferredName || '').trim().slice(0, 60);
      const fallbackName = (u.displayName || u.email?.split('@')[0] || 'بەکارهێنەر').trim().slice(0, 60);
      const provider = u.providerData[0]?.providerId || 'google.com';
      let currentOp: OperationType = OperationType.GET;

      try {
        const ref = doc(db, 'users', u.uid);
        const snap = await getDoc(ref);
        if (snap.exists()) {
          const data = snap.data() as { displayName?: string };
          const effectiveName = safePreferred || data.displayName || fallbackName;
          setDisplayName(effectiveName);
          if (safePreferred && safePreferred !== data.displayName) {
            currentOp = OperationType.UPDATE;
            await updateDoc(ref, {
              displayName: safePreferred,
              photoURL: (u.photoURL || '').slice(0, 500),
              email: (u.email || '').slice(0, 160),
              provider: provider.slice(0, 40),
              updatedAt: serverTimestamp(),
            });
          }
        } else {
          const finalName = safePreferred || fallbackName;
          currentOp = OperationType.CREATE;
          await setDoc(ref, {
            uid: u.uid,
            displayName: finalName,
            email: (u.email || '').slice(0, 160),
            photoURL: (u.photoURL || '').slice(0, 500),
            provider: provider.slice(0, 40),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setDisplayName(finalName);
        }
      } catch (error) {
        setDisplayName(safePreferred || fallbackName);
        try {
          handleFirestoreError(error, currentOp, path);
        } catch {
          // Keep session usable if profile sync encounters transient rule/network issue
        }
      }
    })();

    profileSyncInFlightRef.current.set(u.uid, work);
    void work.finally(() => {
      if (profileSyncInFlightRef.current.get(u.uid) === work) {
        profileSyncInFlightRef.current.delete(u.uid);
      }
    });
    return work;
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        const initial = (nextUser.displayName || nextUser.email?.split('@')[0] || 'بەکارهێنەر').slice(0, 60);
        setDisplayName(initial);
        void syncUserProfileDoc(nextUser);
      } else {
        setDisplayName('');
      }
      setAuthReady(true);
    });
    return unsub;
  }, [syncUserProfileDoc]);

  const signInWithGoogle = useCallback(async (): Promise<boolean> => {
    setBusy(true);
    setAuthError(null);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const cred = await signInWithPopup(auth, provider);
      await syncUserProfileDoc(cred.user);
      return true;
    } catch (err) {
      setAuthError(friendlyAuthError(err, 'google'));
      return false;
    } finally {
      setBusy(false);
    }
  }, [syncUserProfileDoc]);

  const signInWithFacebook = useCallback(async (): Promise<boolean> => {
    setBusy(true);
    setAuthError(null);
    try {
      const provider = new FacebookAuthProvider();
      provider.addScope('public_profile');
      provider.addScope('email');
      const cred = await signInWithPopup(auth, provider);
      await syncUserProfileDoc(cred.user);
      return true;
    } catch (err) {
      setAuthError(friendlyAuthError(err, 'facebook'));
      return false;
    } finally {
      setBusy(false);
    }
  }, [syncUserProfileDoc]);

  const updateDisplayName = useCallback(
    async (nextName: string): Promise<boolean> => {
      const cleaned = nextName.trim().slice(0, 60);
      if (!auth.currentUser || cleaned.length < 2) {
        setAuthError('تکایە ناوێک بنووسە کە لانیکەم 2 پیت بێت.');
        return false;
      }
      setBusy(true);
      setAuthError(null);
      try {
        await updateProfile(auth.currentUser, { displayName: cleaned });
        const ref = doc(db, 'users', auth.currentUser.uid);
        const snap = await getDoc(ref);
        if (snap.exists()) {
          await updateDoc(ref, {
            displayName: cleaned,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            uid: auth.currentUser.uid,
            displayName: cleaned,
            email: (auth.currentUser.email || '').slice(0, 160),
            photoURL: (auth.currentUser.photoURL || '').slice(0, 500),
            provider: (auth.currentUser.providerData[0]?.providerId || 'google.com').slice(0, 40),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        setDisplayName(cleaned);
        return true;
      } catch (err) {
        setAuthError('نەتوانرا ناوەکەت پاشەکەوت بکرێت.');
        console.error('Failed to update display name:', err);
        return false;
      } finally {
        setBusy(false);
      }
    },
    [],
  );

  const signOutUser = useCallback(async () => {
    setBusy(true);
    setAuthError(null);
    try {
      await signOut(auth);
      setDisplayName('');
    } finally {
      setBusy(false);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        displayName,
        authReady,
        busy,
        authError,
        clearAuthError: () => setAuthError(null),
        signInWithGoogle,
        signInWithFacebook,
        updateDisplayName,
        signOutUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
