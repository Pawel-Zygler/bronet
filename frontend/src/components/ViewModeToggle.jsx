import React from "react";

// Przełącznik gęstości listy wyników: karty albo zwięzła lista (dawny „Kompakt”).
export function ViewModeToggle({ isCompactView, onToggle }) {
  return (
    <button
      type="button"
      id="compact-view-toggle"
      className={`view-mode-toggle ${isCompactView ? "is-active" : ""}`}
      aria-pressed={isCompactView}
      onClick={onToggle}
      title={isCompactView ? "Pokaż wyniki jako karty" : "Pokaż wyniki jako zwięzłą listę"}
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
        <line x1="8" y1="6" x2="21" y2="6" />
        <line x1="8" y1="12" x2="21" y2="12" />
        <line x1="8" y1="18" x2="21" y2="18" />
        <circle cx="3.5" cy="6" r="1" />
        <circle cx="3.5" cy="12" r="1" />
        <circle cx="3.5" cy="18" r="1" />
      </svg>
      Widok listy
    </button>
  );
}
