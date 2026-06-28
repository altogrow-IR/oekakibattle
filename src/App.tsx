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

type Screen = "home" | "draw" | "list" | "battleSetup" | "battle" | "settings";

export default function App() {
  const [screen, setScreen] = useState<Screen>("home");
  const [characters, setCharacters] = useState<Character[]>([]);
  const [battleSetup, setBattleSetup] = useState<BattleSetup | null>(null);

  useEffect(() => {
    setCharacters(loadCharacters());
  }, []);

  const navigate = (nextScreen: Screen) => {
    setScreen(nextScreen);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const startBattle = (setup: BattleSetup) => {
    setBattleSetup(setup);
    navigate("battle");
  };

  const handleBattleResult = (result: BattleResult) => {
    const saveResult = updateCharacter(result.updatedCharacter);

    if (saveResult.ok) {
      setCharacters(saveResult.characters);
    } else {
      setCharacters((current) =>
        current.map((character) =>
          character.id === result.updatedCharacter.id ? result.updatedCharacter : character,
        ),
      );
    }
  };

  return (
    <div className="app-shell">
      {screen === "home" ? <HomePage onNavigate={navigate} /> : null}
      {screen === "draw" ? (
        <DrawPage onCharactersChanged={setCharacters} onNavigate={navigate} />
      ) : null}
      {screen === "list" ? (
        <CharacterListPage
          characters={characters}
          onCharactersChanged={setCharacters}
          onNavigate={navigate}
        />
      ) : null}
      {screen === "battleSetup" ? (
        <BattleSetupPage characters={characters} onStart={startBattle} onNavigate={navigate} />
      ) : null}
      {screen === "battle" && battleSetup ? (
        <BattlePage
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
