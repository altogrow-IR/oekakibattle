import type { DamagePopup as DamagePopupType } from "../types/battle";

type DamagePopupProps = {
  popup: DamagePopupType;
};

export default function DamagePopup({ popup }: DamagePopupProps) {
  return (
    <div
      className={`damage-popup damage-popup--${popup.target} ${popup.critical ? "is-critical" : ""}`}
      role="status"
    >
      {popup.critical ? "CRITICAL " : ""}-{popup.amount}
    </div>
  );
}
