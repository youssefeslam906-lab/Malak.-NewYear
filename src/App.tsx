import { useCallback, useEffect, useState } from 'react';
import { Lock, Settings } from 'lucide-react';
import { AdminDrawer } from './components/AdminDrawer';
import { AudioController } from './components/AudioController';
import { CelebrationScene } from './components/CelebrationScene';
import { CountdownScene } from './components/CountdownScene';
import { EnvelopeScene } from './components/EnvelopeScene';
import { FireworksCanvas } from './components/FireworksCanvas';
import { PasswordGate } from './components/PasswordGate';
import { StarfieldCanvas } from './components/StarfieldCanvas';
import { StoryScene } from './components/StoryScene';
import type { AppContent, AppStage, AuthStatus, PublicContent } from './types';

export default function App() {
  const [authStatus, setAuthStatus] = useState<AuthStatus | null>(null);
  const [publicContent, setPublicContent] = useState<PublicContent | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminContent, setAdminContent] = useState<AppContent | null>(null);

  const [stage, setStage] = useState<AppStage>('countdown');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [burstTrigger, setBurstTrigger] = useState(0);
  const [autoPlayAudio, setAutoPlayAudio] = useState(false);

  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [adminDrawerOpen, setAdminDrawerOpen] = useState(false);

  const loadPublic = useCallback(async () => {
    const [statusRes, contentRes] = await Promise.all([
      fetch('/api/auth/status'),
      fetch('/api/public/content'),
    ]);
    if (!statusRes.ok || !contentRes.ok) {
      throw new Error('تعذر تحميل البيانات');
    }
    const statusData = (await statusRes.json()) as AuthStatus;
    const contentData = (await contentRes.json()) as PublicContent;
    setAuthStatus(statusData);
    setPublicContent(contentData);
  }, []);

  const loadAdminContent = useCallback(async (activeToken: string) => {
    const res = await fetch('/api/content', {
      headers: { Authorization: `Bearer ${activeToken}` },
    });
    if (res.status === 401) {
      setAdminToken(null);
      setAdminContent(null);
      setAdminDrawerOpen(false);
      setLoginModalOpen(true);
      return;
    }
    if (!res.ok) throw new Error('تعذر تحميل لوحة التحكم');
    const data = (await res.json()) as AppContent;
    setAdminContent(data);
    setPublicContent({
      settings: data.settings,
      memories: data.memories,
      messagesCount: data.messages.length,
    });
  }, []);

  useEffect(() => {
    loadPublic()
      .catch(() => setError('تعذر الاتصال بقاعدة البيانات، جربي إعادة تحميل الصفحة.'))
      .finally(() => setLoading(false));
  }, [loadPublic]);

  const handleOpenAdmin = async () => {
    if (adminToken) {
      try {
        await loadAdminContent(adminToken);
        setAdminDrawerOpen(true);
      } catch {
        setError('تعذر فتح لوحة التحكم حالياً، جرب تاني.');
      }
      return;
    }
    setLoginModalOpen(true);
  };

  const handleAdminAuthenticated = async (newToken: string) => {
    setAdminToken(newToken);
    setLoginModalOpen(false);
    setAuthStatus((prev) =>
      prev ? { ...prev, configured: true, authenticated: true } : prev
    );
    try {
      await loadAdminContent(newToken);
      setAdminDrawerOpen(true);
    } catch {
      setError('تعذر تحميل بيانات لوحة التحكم.');
    }
  };

  const handleAdminLogout = async () => {
    if (adminToken) {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      }).catch(() => {});
    }
    setAdminToken(null);
    setAdminContent(null);
    setAdminDrawerOpen(false);
    await loadPublic();
  };

  const handleStartCelebration = () => {
    setAutoPlayAudio(true);
    setBurstTrigger((prev) => prev + 1);
    setStage('celebration');
  };

  const handleCelebrationDone = useCallback(() => {
    setStage('envelope');
  }, []);

  const handleEnvelopeOpened = () => {
    setStage('story');
    setBurstTrigger((prev) => prev + 1);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleAnswerYes = async () => {
    const res = await fetch('/api/public/answer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ answer: 'yes' }),
    });
    if (!res.ok) return;
    const result = (await res.json()) as {
      questionAnswer: string | null;
      questionAnsweredAt: string | null;
    };
    setPublicContent((prev) =>
      prev
        ? {
            ...prev,
            settings: {
              ...prev.settings,
              questionAnswer: result.questionAnswer,
              questionAnsweredAt: result.questionAnsweredAt,
            },
          }
        : prev
    );
  };

  const handleSendMessage = async (mood: string, body: string) => {
    const res = await fetch('/api/public/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mood, body }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      messagesCount?: number;
      error?: string;
    };
    if (!res.ok || !data.ok) {
      throw new Error(data.error || 'حصلت مشكلة في حفظ الرسالة');
    }
    setPublicContent((prev) =>
      prev
        ? {
            ...prev,
            messagesCount: data.messagesCount ?? prev.messagesCount + 1,
          }
        : prev
    );
    if (adminToken) {
      void loadAdminContent(adminToken);
    }
  };

  const handleRefreshAdmin = async () => {
    if (!adminToken) return;
    await loadAdminContent(adminToken);
  };

  const fireworksActive = Boolean(publicContent && stage === 'celebration');
  const fireworksIntensity = stage === 'celebration' ? 'celebration' : 'ambient';

  return (
    <div className="bg-romantic-canvas relative min-h-dvh w-full overflow-x-hidden text-[#f8f1ee]">
      <StarfieldCanvas />
      <FireworksCanvas
        active={fireworksActive}
        intensity={fireworksIntensity}
        burstTrigger={burstTrigger}
      />

      {/* Subtle top-left button to access password-only Admin Control Panel anytime */}
      {!loading && publicContent && (
        <button
          type="button"
          onClick={() => void handleOpenAdmin()}
          aria-label="لوحة التحكم"
          title="لوحة التحكم"
          className="fixed top-4 left-4 z-40 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/12 bg-[#1a0811]/65 text-[#cbb2ba]/75 backdrop-blur-md transition hover:border-[#f0c969]/45 hover:text-[#f0c969] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0c969]"
        >
          {adminToken ? <Settings className="h-4 w-4" /> : <Lock className="h-3.5 w-3.5" />}
        </button>
      )}

      {loading && (
        <main className="relative z-20 flex min-h-dvh items-center justify-center">
          <p className="font-arabic-display animate-pulse text-2xl text-[#f0c969]">
            جاري التحميل...
          </p>
        </main>
      )}

      {!loading && error && !publicContent && (
        <main className="relative z-20 flex min-h-dvh flex-col items-center justify-center px-6 text-center">
          <p className="text-sm text-rose-200">{error}</p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setError('');
              loadPublic()
                .catch(() => setError('تعذر الاتصال بقاعدة البيانات، جربي إعادة تحميل الصفحة.'))
                .finally(() => setLoading(false));
            }}
            className="gold-button mt-5 cursor-pointer rounded-full px-6 py-2.5 text-sm font-bold"
          >
            إعادة المحاولة
          </button>
        </main>
      )}

      {!loading && publicContent && (
        <>
          {stage === 'countdown' && (
            <CountdownScene
              yearLabel={publicContent.settings.yearLabel}
              targetDate={publicContent.settings.countdownTarget}
              note={publicContent.settings.countdownNote}
              onStartCelebration={handleStartCelebration}
            />
          )}

          {stage === 'celebration' && (
            <CelebrationScene
              recipientName={publicContent.settings.recipientName}
              onContinue={handleCelebrationDone}
            />
          )}

          {stage === 'envelope' && (
            <EnvelopeScene
              recipientName={publicContent.settings.recipientName}
              letterSalutation={publicContent.settings.letterSalutation}
              onOpened={handleEnvelopeOpened}
            />
          )}

          {stage === 'story' && (
            <StoryScene
              settings={publicContent.settings}
              memories={publicContent.memories}
              messagesCount={publicContent.messagesCount}
              isAdminLoggedIn={Boolean(adminToken)}
              onAnswerYes={handleAnswerYes}
              onSendMessage={handleSendMessage}
              onCelebrateBurst={() => setBurstTrigger((prev) => prev + 1)}
              onReplay={() => {
                setStage('countdown');
                window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
              }}
              onOpenAdmin={() => void handleOpenAdmin()}
            />
          )}

          <AudioController
            audioUrl={publicContent.settings.audioUrl}
            autoPlayRequested={autoPlayAudio}
          />
        </>
      )}

      {authStatus && (
        <PasswordGate
          open={loginModalOpen}
          authStatus={authStatus}
          onClose={() => setLoginModalOpen(false)}
          onAuthenticated={(t) => void handleAdminAuthenticated(t)}
        />
      )}

      {adminToken && adminContent && (
        <AdminDrawer
          open={adminDrawerOpen}
          envManaged={Boolean(authStatus?.envManaged)}
          settings={adminContent.settings}
          memories={adminContent.memories}
          messages={adminContent.messages}
          token={adminToken}
          onClose={() => setAdminDrawerOpen(false)}
          onRefresh={handleRefreshAdmin}
          onLogout={() => void handleAdminLogout()}
        />
      )}
    </div>
  );
}
