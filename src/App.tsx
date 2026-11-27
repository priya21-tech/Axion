/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { AdminControlScreen } from './components/AdminControlScreen';
import { FloatingBanner } from './components/FloatingBanner';
import { IdeWorkspaceScreen } from './components/IdeWorkspaceScreen';
import { NetworkIssueLoader } from './components/NetworkIssueLoader';
import { ProfileScreen } from './components/ProfileScreen';
import { SignInScreen } from './components/SignInScreen';
import { StartupBootSequence } from './components/StartupBootSequence';
import { ScreenName, UserProfile } from './types/axion';

const LOGO_URL = '/src/assets/images/axion_logo.jpg';
const AVATAR_URL = '/src/assets/images/julian_profile_avatar_1795776538185.jpg';

const SESSION_STORAGE_KEY = 'axion-session';

const DEFAULT_USER: UserProfile = {
  name: 'Julian Vance',
  initials: 'JV',
  email: 'julian@axion.dev',
  role: 'Principal Arch · Superadmin',
  device: 'MacBook Pro 16"',
  avatarUrl: AVATAR_URL,
};

interface StoredIdeSession extends UserProfile {
  hasIdeAccount: boolean;
}

function readStoredIdeSession(): StoredIdeSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredIdeSession>;
    if (parsed && parsed.hasIdeAccount && parsed.email) {
      return {
        ...DEFAULT_USER,
        ...parsed,
        hasIdeAccount: true,
      };
    }
  } catch {
    // Ignore malformed localStorage payload
  }
  return null;
}

export default function App() {
  const [initialSession] = useState<StoredIdeSession | null>(() => readStoredIdeSession());
  const [showBootOverlay, setShowBootOverlay] = useState(true);
  const [pageRevealState, setPageRevealState] = useState<'hidden' | 'revealing' | 'clean'>('hidden');
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [isCheckingNetwork, setIsCheckingNetwork] = useState(false);
  const [screen, setScreen] = useState<ScreenName>(() => (initialSession ? 'ide' : 'auth'));
  const [previousScreen, setPreviousScreen] = useState<'ide' | 'admin'>('ide');
  const [transitionType, setTransitionType] = useState<'push' | 'push_back' | 'none'>('none');
  const [bannerVisible, setBannerVisible] = useState(true);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('axion-theme');
      if (saved === 'light' || saved === 'dark') return saved;
    }
    return 'dark';
  });

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleRetryConnection = async () => {
    setIsCheckingNetwork(true);
    try {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setIsOnline(false);
        return;
      }
      const res = await fetch(window.location.href, {
        method: 'HEAD',
        cache: 'no-store',
      });
      setIsOnline(res.ok);
    } catch {
      setIsOnline(false);
    } finally {
      window.setTimeout(() => setIsCheckingNetwork(false), 450);
    }
  };

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    window.localStorage.setItem('axion-theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const [user, setUser] = useState<UserProfile>(() =>
    initialSession
      ? {
          name: initialSession.name,
          initials: initialSession.initials,
          email: initialSession.email,
          role: initialSession.role,
          device: initialSession.device,
          avatarUrl: initialSession.avatarUrl,
        }
      : DEFAULT_USER
  );

  const handleLaunchWorkspace = (userOverride?: Partial<UserProfile> & { remember?: boolean }) => {
    const { remember = true, ...profileFields } = userOverride ?? {};
    const nextUser: UserProfile = {
      ...user,
      ...profileFields,
    };
    setUser(nextUser);

    if (typeof window !== 'undefined') {
      if (remember) {
        const sessionPayload: StoredIdeSession = {
          ...nextUser,
          hasIdeAccount: true,
        };
        window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(sessionPayload));
      } else {
        window.localStorage.removeItem(SESSION_STORAGE_KEY);
      }
    }

    setTransitionType('push');
    setScreen('ide');
  };

  const handleOpenAdmin = () => {
    setTransitionType('none');
    setScreen('admin');
  };

  const handleBackToIde = () => {
    setTransitionType('none');
    setScreen('ide');
  };

  const handleOpenProfile = () => {
    if (screen === 'ide' || screen === 'admin') {
      setPreviousScreen(screen);
    }
    setTransitionType('push');
    setScreen('profile');
  };

  const handleBackFromProfile = () => {
    setTransitionType('push_back');
    setScreen(previousScreen);
  };

  const handleUpdateProfile = (updates: Partial<UserProfile>) => {
    const nextUser: UserProfile = {
      ...user,
      ...updates,
    };
    setUser(nextUser);

    if (typeof window !== 'undefined') {
      try {
        const existingRaw = window.localStorage.getItem(SESSION_STORAGE_KEY);
        if (existingRaw) {
          const parsed = JSON.parse(existingRaw) as Partial<StoredIdeSession>;
          if (parsed.hasIdeAccount) {
            window.localStorage.setItem(
              SESSION_STORAGE_KEY,
              JSON.stringify({ ...nextUser, hasIdeAccount: true })
            );
          }
        }
      } catch {
        // Ignore storage errors
      }
    }
  };

  const handleSignOut = () => {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
    }
    setTransitionType('push_back');
    setScreen('auth');
  };

  const handleBannerAction = () => {
    if (screen === 'auth') {
      handleLaunchWorkspace();
    } else if (screen === 'ide') {
      handleOpenAdmin();
    } else {
      handleBackToIde();
    }
  };

  const networkIssueModal = !isOnline && (
    <div
      className="fixed inset-0 z-[110] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      role="alertdialog"
      aria-modal="true"
      aria-label="Network connectivity issue"
    >
      <div className="w-full max-w-sm bg-surface-container border border-outline-variant rounded-lg shadow-2xl p-6 flex flex-col items-center gap-5">
        <NetworkIssueLoader
          title="Network Issue Detected"
          subtitle="Unable to reach Axion relay nodes. Attempting to restore connection..."
        />
        <button
          type="button"
          onClick={handleRetryConnection}
          disabled={isCheckingNetwork}
          className="px-4 py-2 rounded bg-primary-container hover:bg-secondary-container text-on-primary-container font-sans text-xs font-medium transition-colors disabled:opacity-60 cursor-pointer"
        >
          {isCheckingNetwork ? 'Checking Connection...' : 'Retry Connection'}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {pageRevealState !== 'hidden' && (
        <div
          className={pageRevealState === 'revealing' ? 'axion-blur-reveal min-h-screen w-full' : ''}
          onAnimationEnd={(e) => {
            if (e.animationName === 'axion-blur-reveal') {
              setPageRevealState('clean');
            }
          }}
        >
          <div
            key={screen}
            className={
              transitionType === 'push'
                ? 'animate-[fadeSlideIn_180ms_cubic-bezier(0.16,1,0.3,1)]'
                : transitionType === 'push_back'
                ? 'animate-[fadeSlideBack_180ms_cubic-bezier(0.16,1,0.3,1)]'
                : ''
            }
          >
            {screen === 'auth' && (
              <SignInScreen
                onLaunchWorkspace={handleLaunchWorkspace}
                logoUrl={LOGO_URL}
                theme={theme}
                onToggleTheme={toggleTheme}
              />
            )}
            {screen === 'ide' && (
              <IdeWorkspaceScreen
                user={user}
                logoUrl={LOGO_URL}
                onOpenAdmin={handleOpenAdmin}
                onOpenProfile={handleOpenProfile}
                onSignOut={handleSignOut}
                theme={theme}
                onToggleTheme={toggleTheme}
              />
            )}
            {screen === 'admin' && (
              <AdminControlScreen
                user={user}
                onBackToIde={handleBackToIde}
                onOpenProfile={handleOpenProfile}
                onLogout={handleSignOut}
                theme={theme}
                onToggleTheme={toggleTheme}
              />
            )}
            {screen === 'profile' && (
              <ProfileScreen
                user={user}
                logoUrl={LOGO_URL}
                previousScreen={previousScreen}
                onBack={handleBackFromProfile}
                onOpenIde={handleBackToIde}
                onOpenAdmin={handleOpenAdmin}
                onUpdateProfile={handleUpdateProfile}
                onSignOut={handleSignOut}
                theme={theme}
                onToggleTheme={toggleTheme}
              />
            )}
          </div>

          <FloatingBanner
            screen={screen}
            visible={bannerVisible}
            onDismiss={() => setBannerVisible(false)}
            onPrimaryAction={handleBannerAction}
          />
        </div>
      )}

      {showBootOverlay && (
        <StartupBootSequence
          onStartExit={() => setPageRevealState('revealing')}
          onComplete={() => setShowBootOverlay(false)}
        />
      )}
      {networkIssueModal}
    </>
  );
}
