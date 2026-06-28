type HitEffectProps = {
  target: "player" | "cpu";
  critical: boolean;
};

export default function HitEffect({ target, critical }: HitEffectProps) {
  return (
    <span
      className={`hit-effect hit-effect--${target} ${critical ? "is-critical" : ""}`}
      aria-hidden="true"
    />
  );
}
