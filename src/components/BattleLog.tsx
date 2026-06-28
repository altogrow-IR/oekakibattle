type BattleLogProps = {
  logs: string[];
};

export default function BattleLog({ logs }: BattleLogProps) {
  return (
    <ol className="battle-log" aria-live="polite">
      {logs.map((log, index) => (
        <li key={`${log}-${index}`}>{log}</li>
      ))}
    </ol>
  );
}
