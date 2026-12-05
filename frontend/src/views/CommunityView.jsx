import React from "react";
import { AchievementsView } from "./AchievementsView";
import { GlobalStatsView } from "./GlobalStatsView";
import { RankingsView } from "./RankingsView";

export const COMMUNITY_TABS = [
  { key: "rankings", label: "Ranking", path: "/rankingi" },
  { key: "achievements", label: "Osiągnięcia", path: "/osiagniecia" },
  { key: "chlopchain", label: "Księga Chłopchain", path: "/chlopchain" },
];

// Społeczność łączy ranking, osiągnięcia i księgę Chłopchain w jednej sekcji z zakładkami.
// Każda zakładka ma własny adres, więc stare linki (/rankingi, /osiagniecia, /chlopchain) działają dalej.
export function CommunityView({ tab, myProfile, onOpenProfile, onNavigate }) {
  const handleTab = (e, path) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <section className="community-view view-animate" aria-labelledby="community-heading">
      <header className="page-header">
        <h1 id="community-heading" className="page-title">
          Społeczność
        </h1>
        <p className="page-lead">
          Kto najczęściej pomaga, jakie odznaki można zdobyć i pełna księga potwierdzonych pomocy.
        </p>
      </header>

      <nav className="section-tabs" aria-label="Widoki społeczności">
        {COMMUNITY_TABS.map((t) => (
          <a
            key={t.key}
            href={t.path}
            id={`community-tab-${t.key}`}
            className={`section-tab ${tab === t.key ? "is-active" : ""}`}
            aria-current={tab === t.key ? "page" : undefined}
            onClick={(e) => handleTab(e, t.path)}
          >
            {t.label}
          </a>
        ))}
      </nav>

      <div className="community-panel">
        {tab === "rankings" && <RankingsView onOpenProfile={onOpenProfile} onNavigate={onNavigate} />}
        {tab === "achievements" && (
          <AchievementsView myProfile={myProfile} onOpenProfile={onOpenProfile} onNavigate={onNavigate} />
        )}
        {tab === "chlopchain" && (
          <GlobalStatsView myProfile={myProfile} onOpenProfile={onOpenProfile} onNavigate={onNavigate} />
        )}
      </div>
    </section>
  );
}
