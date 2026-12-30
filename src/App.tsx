import { useCallback, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { EmbeddedGamePlayer } from './components/EmbeddedGamePlayer';
import { ImportGameModal } from './components/ImportGameModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import { TrendAnalysisModal } from './components/Modals';
import { StudioPortal } from './components/StudioPortal';
import { subscribeAuth, testFirestoreConnection } from './firebase';
import { audioEngine } from './game/audio';
import { loadProgress, saveProgress } from './game/storage';
import { GameMode, SavedProgress } from './game/types';
import { KromaxGame } from './games/KromaxGame';
import { MarsReflexGame } from './games/MarsReflexGame';
import { loadMarsStats } from './games/mars/marsStorage';
import { MassiveGunshipGame } from './games/MassiveGunshipGame';
import { loadGunshipBestScore } from './games/gunship/types';
import { Prisma2048Game } from './games/Prisma2048Game';
import {
  ImportedStudioGame,
  loadImportedGames,
  loadPrisma2048Best,
  saveImportedGames,
} from './studio/catalog';

type StudioRoute =
  | { view: 'STUDIO' }
  | { view: 'KROMAX'; initialMode?: GameMode }
  | { view: 'GUNSHIP'; initialScreen?: 'MENU' | 'TRAINING' | 'COMBAT' }
  | { view: 'MARS_REFLEX' }
  | { view: 'PRISMA2048' }
  | { view: 'IMPORTED'; game: ImportedStudioGame };

export default function App() {
  const [route, setRoute] = useState<StudioRoute>({ view: 'STUDIO' });
  const [user, setUser] = useState<User | null>(null);

  const [progress, setProgress] = useState<SavedProgress>(() => {
    const loaded = loadProgress();
    audioEngine.setMuted(loaded.muted);
    return loaded;
  });

  const [prisma2048Best, setPrisma2048Best] = useState<number>(() => loadPrisma2048Best());
  const [gunshipBest, setGunshipBest] = useState<number>(() => loadGunshipBestScore());
  const [marsBestEuros, setMarsBestEuros] = useState<number>(() => loadMarsStats().bestEuros);
  const [importedGames, setImportedGames] = useState<ImportedStudioGame[]>(() =>
    loadImportedGames()
  );

  // Global Studio Modals
  const [leaderboardModalMode, setLeaderboardModalMode] = useState<GameMode | null>(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showTrends, setShowTrends] = useState(false);

  useEffect(() => {
    testFirestoreConnection();
    return subscribeAuth(setUser);
  }, []);

  const persistUpdate = useCallback((updater: (prev: SavedProgress) => SavedProgress) => {
    setProgress((prev) => {
      const next = updater(prev);
      saveProgress(next);
      return next;
    });
  }, []);

  const toggleMute = useCallback(() => {
    persistUpdate((prev) => {
      const muted = !prev.muted;
      audioEngine.setMuted(muted);
      if (!muted) {
        audioEngine.playPick();
      }
      return { ...prev, muted };
    });
  }, [persistUpdate]);

  const handleImportGame = (game: ImportedStudioGame) => {
    setImportedGames((prev) => {
      const next = [game, ...prev];
      saveImportedGames(next);
      return next;
    });
  };

  const handleRemoveImportedGame = (id: string) => {
    audioEngine.playPick();
    setImportedGames((prev) => {
      const next = prev.filter((g) => g.id !== id);
      saveImportedGames(next);
      return next;
    });
  };

  const goStudio = useCallback(() => {
    audioEngine.playPick();
    setRoute({ view: 'STUDIO' });
  }, []);

  return (
    <>
      {route.view === 'STUDIO' ? (
        <StudioPortal
          user={user}
          progress={progress}
          gunshipBest={gunshipBest}
          marsBestEuros={marsBestEuros}
          prisma2048Best={prisma2048Best}
          importedGames={importedGames}
          muted={progress.muted}
          onToggleMute={toggleMute}
          onLaunchKromax={(m) => {
            audioEngine.playPick();
            setRoute({ view: 'KROMAX', initialMode: m });
          }}
          onLaunchGunship={(initialScreen) => {
            audioEngine.playPick();
            setRoute({ view: 'GUNSHIP', initialScreen });
          }}
          onLaunchMarsReflex={() => {
            audioEngine.playPick();
            setRoute({ view: 'MARS_REFLEX' });
          }}
          onLaunchPrisma2048={() => {
            audioEngine.playPick();
            setRoute({ view: 'PRISMA2048' });
          }}
          onLaunchImported={(game) => {
            audioEngine.playPick();
            setRoute({ view: 'IMPORTED', game });
          }}
          onRemoveImported={handleRemoveImportedGame}
          onOpenImportModal={() => setShowImportModal(true)}
          onOpenLeaderboard={(m) => setLeaderboardModalMode(m ?? 'campaign')}
          onOpenTrends={() => setShowTrends(true)}
        />
      ) : route.view === 'KROMAX' ? (
        <KromaxGame
          user={user}
          progress={progress}
          onPersistUpdate={persistUpdate}
          onToggleMute={toggleMute}
          initialMode={route.initialMode}
          onBackToStudio={goStudio}
          onOpenLeaderboard={(m) => setLeaderboardModalMode(m ?? 'campaign')}
          onOpenTrends={() => setShowTrends(true)}
        />
      ) : route.view === 'GUNSHIP' ? (
        <MassiveGunshipGame
          muted={progress.muted}
          onToggleMute={toggleMute}
          onBackToStudio={goStudio}
          initialScreen={route.initialScreen}
          onBestScoreChanged={setGunshipBest}
        />
      ) : route.view === 'MARS_REFLEX' ? (
        <MarsReflexGame
          muted={progress.muted}
          onToggleMute={toggleMute}
          onBackToStudio={goStudio}
          onBestChanged={setMarsBestEuros}
        />
      ) : route.view === 'PRISMA2048' ? (
        <Prisma2048Game
          muted={progress.muted}
          onToggleMute={toggleMute}
          onBackToStudio={goStudio}
          onScoreChanged={setPrisma2048Best}
        />
      ) : (
        <EmbeddedGamePlayer game={route.game} onBackToStudio={goStudio} />
      )}

      {leaderboardModalMode ? (
        <LeaderboardModal
          initialMode={leaderboardModalMode}
          user={user}
          progress={progress}
          onClose={() => setLeaderboardModalMode(null)}
        />
      ) : null}

      {showImportModal ? (
        <ImportGameModal
          onImport={handleImportGame}
          onClose={() => setShowImportModal(false)}
        />
      ) : null}

      {showTrends ? <TrendAnalysisModal onClose={() => setShowTrends(false)} /> : null}
    </>
  );
}
