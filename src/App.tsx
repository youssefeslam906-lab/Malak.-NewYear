import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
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
import {
  ADMIN_EMAIL,
  auth,
  db,
  DEFAULT_SETTINGS,
  handleFirestoreError,
  INITIAL_MEMORIES,
  OperationType,
} from './firebase';
import type { AppStage, MemoryItem, MessageItem, SiteSettings } from './types';

function toIsoString(value: unknown): string {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [hasCloudSettings, setHasCloudSettings] = useState(false);
  const [memories, setMemories] = useState<MemoryItem[]>(
    INITIAL_MEMORIES.map((m) => ({ ...m, createdAt: '' }))
  );
  const [messages, setMessages] = useState<MessageItem[]>([]);

  const [stage, setStage] = useState<AppStage>('countdown');
  const [loading, setLoading] = useState(true);
  const [burstTrigger, setBurstTrigger] = useState(0);
  const [autoPlayAudio, setAutoPlayAudio] = useState(false);

  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [adminDrawerOpen, setAdminDrawerOpen] = useState(false);

  const isAdmin = Boolean(
    currentUser && currentUser.email === ADMIN_EMAIL && currentUser.emailVerified
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const loadPublicData = useCallback(async () => {
    try {
      const settingsSnap = await getDoc(doc(db, 'settings', 'main'));
      if (settingsSnap.exists()) {
        const d = settingsSnap.data();
        setHasCloudSettings(true);
        setSettings({
          recipientName: String(d.recipientName || 'ملك'),
          yearLabel: String(d.yearLabel || '2027'),
          countdownTarget: String(d.countdownTarget || '2027-01-01T00:00:00'),
          countdownNote: String(d.countdownNote || ''),
          letterSalutation: String(d.letterSalutation || 'ملك،'),
          letterBody: String(d.letterBody || ''),
          letterClosing: String(d.letterClosing || 'حبيبك'),
          questionTitle: String(d.questionTitle || 'نكمّل 2027 سوا؟'),
          questionAnswer: d.questionAnswer === 'yes' ? 'yes' : '',
          questionAnsweredAt: d.questionAnsweredAt ? toIsoString(d.questionAnsweredAt) : null,
          audioUrl: String(d.audioUrl || ''),
          updatedAt: toIsoString(d.updatedAt),
        });
      } else {
        setHasCloudSettings(false);
        setSettings(DEFAULT_SETTINGS);
      }
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.GET, 'settings/main');
      } catch {
        // Keep graceful default view if Firestore is momentarily offline
      }
    }

    try {
      const memQuery = query(
        collection(db, 'memories'),
        where('visibility', '==', 'public'),
        limit(50)
      );
      const memSnap = await getDocs(memQuery);
      if (!memSnap.empty) {
        const loaded: MemoryItem[] = memSnap.docs
          .map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              imageUrl: String(d.imageUrl || ''),
              caption: String(d.caption || ''),
              memoryDate: String(d.memoryDate || ''),
              sortOrder: Number(d.sortOrder || 0),
              imageScale: Number(d.imageScale || 1),
              visibility: 'public' as const,
              createdAt: toIsoString(d.createdAt),
            };
          })
          .sort((a, b) => a.sortOrder - b.sortOrder);
        setMemories(loaded);
      } else {
        setMemories(INITIAL_MEMORIES.map((m) => ({ ...m, createdAt: '' })));
      }
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.LIST, 'memories');
      } catch {
        // Keep bundled preserved photos visible
      }
    }
  }, []);

  const loadAdminMessages = useCallback(async () => {
    if (!authReady || !isAdmin) return;
    try {
      const msgQuery = query(
        collection(db, 'messages'),
        orderBy('createdAt', 'desc'),
        limit(100)
      );
      const msgSnap = await getDocs(msgQuery);
      setMessages(
        msgSnap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            mood: String(d.mood || ''),
            body: String(d.body || ''),
            createdAt: toIsoString(d.createdAt),
          };
        })
      );
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.LIST, 'messages');
      } catch {
        // Handled cleanly via console log inside handleFirestoreError
      }
    }
  }, [authReady, isAdmin]);

  useEffect(() => {
    loadPublicData().finally(() => setLoading(false));
  }, [loadPublicData]);

  useEffect(() => {
    if (authReady && isAdmin) {
      void loadAdminMessages();
    } else {
      setMessages([]);
    }
  }, [authReady, isAdmin, loadAdminMessages]);

  const handleOpenAdmin = async () => {
    if (isAdmin) {
      await Promise.all([loadPublicData(), loadAdminMessages()]);
      setAdminDrawerOpen(true);
      return;
    }
    setLoginModalOpen(true);
  };

  const handleAdminAuthenticated = async (user: User) => {
    setCurrentUser(user);
    setLoginModalOpen(false);
    setAdminDrawerOpen(true);
  };

  const handleAdminLogout = async () => {
    await signOut(auth).catch(() => {});
    setAdminDrawerOpen(false);
    setMessages([]);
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
    setSettings((prev) => ({
      ...prev,
      questionAnswer: 'yes',
      questionAnsweredAt: new Date().toISOString(),
    }));

    if (!hasCloudSettings) {
      return;
    }

    try {
      await updateDoc(doc(db, 'settings', 'main'), {
        questionAnswer: 'yes',
        questionAnsweredAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'settings/main');
    }
  };

  const handleSendMessage = async (mood: string, body: string) => {
    const cleanMood = mood.trim().slice(0, 60);
    const cleanBody = body.trim().slice(0, 2000);
    if (!cleanBody) {
      throw new Error('اكتبي رسالة الأول قبل ما تبعتي');
    }
    try {
      await addDoc(collection(db, 'messages'), {
        mood: cleanMood,
        body: cleanBody,
        createdAt: serverTimestamp(),
      });
      if (isAdmin) {
        await loadAdminMessages();
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'messages');
    }
  };

  const handleRefreshAll = async () => {
    await Promise.all([loadPublicData(), loadAdminMessages()]);
  };

  const fireworksActive = stage === 'celebration';
  const fireworksIntensity = stage === 'celebration' ? 'celebration' : 'ambient';

  return (
    <div className="bg-romantic-canvas relative min-h-dvh w-full overflow-x-hidden text-[#f8f1ee]">
      <StarfieldCanvas />
      <FireworksCanvas
        active={fireworksActive}
        intensity={fireworksIntensity}
        burstTrigger={burstTrigger}
      />

      {/* Subtle top-left button to open the Firebase-protected Admin Control Panel */}
      {!loading && (
        <button
          type="button"
          onClick={() => void handleOpenAdmin()}
          aria-label="لوحة التحكم"
          title="لوحة التحكم"
          className="fixed top-4 left-4 z-40 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/12 bg-[#1a0811]/65 text-[#cbb2ba]/75 backdrop-blur-md transition hover:border-[#f0c969]/45 hover:text-[#f0c969] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0c969]"
        >
          {isAdmin ? <Settings className="h-4 w-4" /> : <Lock className="h-3.5 w-3.5" />}
        </button>
      )}

      {loading ? (
        <main className="relative z-20 flex min-h-dvh items-center justify-center">
          <p className="font-arabic-display animate-pulse text-2xl text-[#f0c969]">
            جاري التحميل...
          </p>
        </main>
      ) : (
        <>
          {stage === 'countdown' && (
            <CountdownScene
              yearLabel={settings.yearLabel}
              targetDate={settings.countdownTarget}
              note={settings.countdownNote}
              onStartCelebration={handleStartCelebration}
            />
          )}

          {stage === 'celebration' && (
            <CelebrationScene
              recipientName={settings.recipientName}
              onContinue={handleCelebrationDone}
            />
          )}

          {stage === 'envelope' && (
            <EnvelopeScene
              recipientName={settings.recipientName}
              letterSalutation={settings.letterSalutation}
              onOpened={handleEnvelopeOpened}
            />
          )}

          {stage === 'story' && (
            <StoryScene
              settings={settings}
              memories={memories}
              messagesCount={messages.length}
              isAdminLoggedIn={isAdmin}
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
            audioUrl={settings.audioUrl}
            autoPlayRequested={autoPlayAudio}
          />
        </>
      )}

      <PasswordGate
        open={loginModalOpen}
        currentUser={currentUser}
        onClose={() => setLoginModalOpen(false)}
        onAuthenticated={(u) => void handleAdminAuthenticated(u)}
      />

      {isAdmin && currentUser && (
        <AdminDrawer
          open={adminDrawerOpen}
          adminEmail={currentUser.email || ADMIN_EMAIL}
          hasCloudSettings={hasCloudSettings}
          settings={settings}
          memories={memories}
          messages={messages}
          onClose={() => setAdminDrawerOpen(false)}
          onRefresh={handleRefreshAll}
          onLogout={() => void handleAdminLogout()}
        />
      )}
    </div>
  );
}
