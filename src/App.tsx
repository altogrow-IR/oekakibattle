import { useEffect, useState } from "react";
import BattlePage from "./pages/BattlePage";
import BattleSetupPage from "./pages/BattleSetupPage";
import CharacterListPage from "./pages/CharacterListPage";
import DrawPage from "./pages/DrawPage";
import HomePage from "./pages/HomePage";
import SettingsPage from "./pages/SettingsPage";
import type { BattleResult, BattleSetup } from "./types/battle";
import type { Character } from "./types/character";
import { loadCharacters, updateCharacter } from "./utils/characterStorage";
import { nextChallenge } from './utils/progression';

type Screen = "home" | "draw" | "list" | "battleSetup" | "battle" | "settings";

export default function App() {
  const [screen, setScreen] = useState<Screen>("home");
  const [characters, setCharacters] = useState<Character[]>([]);
  const [battleSetup, setBattleSetup] = useState<BattleSetup | null>(null);
  const [battleNumber, setBattleNumber] = useState(0);
  const [pendingSave, setPendingSave] = useState<Character | null>(null);
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    setCharacters(loadCharacters());
  }, []);

  useEffect(() => {
    if (!pendingSave) return;
    const protect = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', protect);
    return () => window.removeEventListener('beforeunload', protect);
  }, [pendingSave]);

  const navigate = (nextScreen: Screen) => {
    setScreen(nextScreen);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const startBattle = (setup: BattleSetup) => {
    if (pendingSave) return;
    setBattleSetup(setup);
    setBattleNumber(current => current + 1);
    navigate("battle");
  };

  const handleBattleResult = (result: BattleResult) => {
    const saveResult = updateCharacter(result.updatedCharacter);

    if (saveResult.ok) {
      setCharacters(saveResult.characters);
      setPendingSave(null);
      setSaveError('');
    } else {
      setPendingSave(result.updatedCharacter);
      setSaveError('成長データを保存できませんでした。この画面を閉じずに、再保存してください。');
      setCharacters((current) =>
        current.map((character) =>
          character.id === result.updatedCharacter.id ? result.updatedCharacter : character,
        ),
      );
    }
  };

  const retrySave = () => {
    if (!pendingSave) return;
    const saved = updateCharacter(pendingSave);
    if (saved.ok) { setCharacters(saved.characters); setPendingSave(null); setSaveError(''); }
  };

  const handleCharactersChanged = (nextCharacters: Character[]) => {
    setCharacters(nextCharacters.map(character => character.id === pendingSave?.id ? pendingSave : character));
  };

  return (
    <div className="app-shell">
      {saveError ? <div className="save-warning" role="alert"><p>{saveError}</p><button type="button" className="secondary-button" onClick={retrySave}>再保存する</button></div> : null}
      {screen === "home" ? <HomePage characters={characters} onNavigate={navigate} onContinue={character => { setBattleSetup({ playerCharacterId: character.id, cpuCharacterId: nextChallenge(character)?.id ?? 'cpu-lv-50', difficulty: 'normal' }); navigate('battleSetup'); }} /> : null}
      {screen === "draw" ? (
        <DrawPage onCharactersChanged={handleCharactersChanged} onNavigate={navigate} />
      ) : null}
      {screen === "list" ? (
        <CharacterListPage
          saveBlocked={Boolean(pendingSave)}
          characters={characters}
          onCharactersChanged={handleCharactersChanged}
          onNavigate={navigate}
        />
      ) : null}
      {screen === "battleSetup" ? (
        <BattleSetupPage characters={characters} previousSetup={battleSetup} saveBlocked={Boolean(pendingSave)} onStart={startBattle} onNavigate={navigate} />
      ) : null}
      {screen === "battle" && battleSetup ? (
        <BattlePage
          key={battleNumber}
          saveBlocked={Boolean(pendingSave)}
          onRematch={() => startBattle(battleSetup)}
          characters={characters}
          setup={battleSetup}
          onBattleResult={handleBattleResult}
          onNavigate={navigate}
        />
      ) : null}
      {screen === "settings" ? <SettingsPage onNavigate={navigate} /> : null}
    </div>
  );
}
