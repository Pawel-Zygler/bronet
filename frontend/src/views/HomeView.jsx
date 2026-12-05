import React, { useEffect, useMemo, useRef, useState } from "react";
import { ProfileCard } from "../components/ProfileCard";
import { normalizeText } from "../utils/text";
import { paginate } from "../utils/pagination";
import { ViewModeToggle } from "../components/ViewModeToggle";
import { countMatches, profileCompleteness, sortByMatch } from "../utils/matching";

export const SEARCH_MODES = [
  { key: "all", label: "Wszyscy" },
  { key: "can_help", label: "Kto mi pomoże" },
  { key: "need_help", label: "Komu ja pomogę" },
];

export function HomeView({
  searchQuery,
  searchMode,
  skillsCatalog,
  profiles,
  isSearching,
  searchError,
  myProfile,
  isCompactView,
  onToggleCompactView,
  onSearchChange,
  onSearchSubmit,
  onOpenProfile,
  onNavigate,
  onMessage,
}) {
  const inputRef = useRef(null);
  const resultsRef = useRef(null);
  const [currentPage, setCurrentPage] = useState(1);

  const trimmedQuery = searchQuery.trim();
  const activeNorm = normalizeText(searchQuery);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, searchMode]);

  const popularSource =
    searchMode === "can_help"
      ? skillsCatalog.can_help
      : searchMode === "need_help"
        ? skillsCatalog.need_help
        : skillsCatalog.all;

  const popularItems = (popularSource || []).slice(0, 12);

  const handlePopularClick = (skill) => {
    if (activeNorm && activeNorm === normalizeText(skill)) {
      onSearchChange("", searchMode);
    } else {
      onSearchChange(skill, searchMode);
    }
  };

  const handleCardSkillClick = (skill, mode) => {
    onSearchChange(skill, mode || "all");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (onSearchSubmit) {
      onSearchSubmit();
    }
  };

  const modeLabel =
    searchMode === "can_help"
      ? "wśród tych, którzy pomagają"
      : searchMode === "need_help"
        ? "wśród tych, którzy szukają pomocy"
        : "";

  const sortedProfiles = useMemo(() => sortByMatch(profiles, myProfile), [profiles, myProfile]);
  const matchCounts = useMemo(() => countMatches(profiles, myProfile), [profiles, myProfile]);
  const completeness = profileCompleteness(myProfile);

  const shouldShowResults = Boolean(
    trimmedQuery || isCompactView || searchError || (profiles && profiles.length > 0)
  );

  const {
    page: safePage,
    totalPages,
    startIndex,
    endIndex,
    pageItems: pagedProfiles,
  } = paginate(sortedProfiles, currentPage);

  const handlePageChange = (newPage) => {
    setCurrentPage(newPage);
    if (resultsRef.current) {
      resultsRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      window.scrollTo({ top: 150, behavior: "smooth" });
    }
  };

  return (
    <section
      id="view-home"
      className={`view view-animate ${isCompactView ? "is-compact-mode" : ""}`}
      aria-labelledby="home-heading"
    >
      <header className="home-header">
        <h1 className="hero-title" id="home-heading">
          Jeden chłop pomaga drugiemu
        </h1>
        <p className="hero-subtitle">
          Wpisz, z czym potrzebujesz pomocy albo w czym możesz pomóc. Wymiana 1:1, za free.{" "}
          <span className="hero-manifesto">No women. No money. No bs.</span>
        </p>
      </header>

      <div className="search-section">
        <form role="search" aria-label="Wyszukiwarka profili" onSubmit={handleFormSubmit}>
          <div className="search-box">
            <svg
              className="search-icon"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <line x1="20" y1="20" x2="16.35" y2="16.35" />
            </svg>
            <input
              ref={inputRef}
              type="search"
              id="search-input"
              className="search-input"
              aria-label="Szukaj umiejętności albo chłopa po imieniu"
              placeholder="np. hydraulika, excel, trening siłowy"
              enterKeyHint="search"
              autoComplete="off"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value, searchMode)}
              onKeyDown={(e) => {
                if (e.key === "Escape" && searchQuery) {
                  e.preventDefault();
                  onSearchChange("", searchMode);
                } else if (e.key === "Enter") {
                  if (onSearchSubmit) {
                    onSearchSubmit();
                  }
                }
              }}
            />
            {searchQuery && (
              <button
                type="button"
                className="search-clear"
                aria-label="Wyczyść wyszukiwanie"
                onClick={() => {
                  onSearchChange("", searchMode);
                  inputRef.current?.focus();
                }}
              >
                ×
              </button>
            )}
          </div>
          <button type="submit" className="btn btn-primary search-submit">
            Szukaj
          </button>
        </form>

        <div className="segmented filter-bar" role="group" aria-label="Filtruj zakres wyszukiwania">
          {SEARCH_MODES.map((item) => (
            <button
              key={item.key}
              type="button"
              aria-pressed={searchMode === item.key}
              className={`segmented-btn ${searchMode === item.key ? "is-active" : ""}`}
              onClick={() => onSearchChange(searchQuery, item.key)}
            >
              {item.label}
            </button>
          ))}
        </div>

        {popularItems.length > 0 && (
          <div className="popular-skills" role="group" aria-label="Popularne umiejętności">
            <span className="popular-label">Popularne:</span>
            {popularItems.map((item) => {
              const isSelected = Boolean(activeNorm && activeNorm === normalizeText(item.skill));
              return (
                <button
                  key={item.skill}
                  type="button"
                  aria-pressed={isSelected}
                  className={`skill-filter-chip ${isSelected ? "is-selected" : ""}`}
                  onClick={() => handlePopularClick(item.skill)}
                >
                  {item.skill}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="home-layout">
      <div className="home-results">
      {shouldShowResults && (
        <div className={`search-results-wrap ${isSearching ? "is-loading" : ""}`}>
          <div className="results-toolbar">
          <div ref={resultsRef} className="results-header" role="status" aria-live="polite">
            <span className="results-count">
              {isSearching && profiles.length === 0
                ? "Szukanie..."
                : trimmedQuery
                  ? `Znalezieni chłopi: ${profiles.length}`
                  : `Wszyscy chłopi: ${profiles.length}`}
              {totalPages > 1 && ` (strona ${safePage} z ${totalPages})`}
            </span>
            <span className="active-filter-hint">
              {trimmedQuery
                ? modeLabel
                  ? `Szukasz „${trimmedQuery}” ${modeLabel}`
                  : `Filtr: „${trimmedQuery}”`
                : modeLabel
                  ? `Wszystkie profile (${modeLabel})`
                  : "Wszystkie profile w bazie"}
            </span>
          </div>
          {onToggleCompactView && (
            <ViewModeToggle isCompactView={isCompactView} onToggle={onToggleCompactView} />
          )}
          </div>

          {searchError ? (
            <div className="empty-state" role="alert">
              Nie udało się pobrać profili: {searchError}
            </div>
          ) : !isSearching && profiles.length === 0 && trimmedQuery ? (
            <div className="empty-state">
              Brak profili pasujących do wyszukiwania „{trimmedQuery}”.
              <br />
              <button
                type="button"
                className="text-action"
                style={{ marginTop: 8 }}
                onClick={() => {
                  onSearchChange("", "all");
                  inputRef.current?.focus();
                }}
              >
                Wyczyść wyszukiwanie
              </button>
            </div>
          ) : isCompactView ? (
            <ul className="compact-profiles-list" role="list">
              {pagedProfiles.map((p) => {
                const canText =
                  p.can_help && p.can_help.length > 0 ? p.can_help.join(", ") : "—";
                const needText =
                  p.need_help && p.need_help.length > 0 ? p.need_help.join(", ") : "—";
                const contactEmail =
                  p.email || (p.contact && p.contact.includes("@") ? p.contact.trim() : "");
                const mailtoHref = contactEmail ? `mailto:${contactEmail}` : null;

                return (
                  <li key={p.id} className="compact-profile-item">
                    <div className="compact-profile-text">
                      <a
                        href={`/profil/${p.id}`}
                        className="compact-profile-name"
                        onClick={(e) => {
                          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                          e.preventDefault();
                          onOpenProfile(p);
                        }}
                      >
                        {p.name}
                      </a>
                      <span className="compact-sep">, </span>
                      <span className="compact-label">pomaga z:</span>{" "}
                      <span className="compact-skills">{canText}</span>
                      <span className="compact-sep">; </span>
                      <span className="compact-label">szuka:</span>{" "}
                      <span className="compact-skills">{needText}</span>
                      <span className="compact-dot">.</span>
                    </div>

                    <div className="compact-profile-actions">
                      {mailtoHref ? (
                        <a
                          href={mailtoHref}
                          className="compact-action-btn compact-email-btn"
                          title={`Napisz e-mail: ${contactEmail}`}
                          aria-label={`Napisz do ${p.name}`}
                        >
                          <svg
                            width="13"
                            height="13"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <rect x="2" y="4" width="20" height="16" rx="2" />
                            <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                          </svg>
                        </a>
                      ) : (
                        <button
                          type="button"
                          className="compact-action-btn compact-email-btn"
                          title={`Kontakt: ${p.contact || "Brak e-maila"}`}
                          aria-label={`Kontakt do ${p.name}`}
                          onClick={() => onOpenProfile(p)}
                        >
                          <svg
                            width="13"
                            height="13"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                          </svg>
                        </button>
                      )}

                      <a
                        href={`/profil/${p.id}`}
                        className="compact-action-btn compact-profile-link"
                        title={`Zobacz profil: ${p.name}`}
                        aria-label={`Profil ${p.name}`}
                        onClick={(e) => {
                          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                          e.preventDefault();
                          onOpenProfile(p);
                        }}
                      >
                        <svg
                          width="13"
                          height="13"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M5 12h14M12 5l7 7-7 7" />
                        </svg>
                      </a>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="profiles-list">
              {pagedProfiles.map((p) => (
                <ProfileCard
                  key={p.id}
                  profile={p}
                  myProfile={myProfile}
                  searchQuery={searchQuery}
                  searchMode={searchMode}
                  onOpenProfile={onOpenProfile}
                  onSelectSkill={handleCardSkillClick}
                  onMessage={onMessage}
                />
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <nav className="pagination-bar" aria-label="Stronicowanie wyników">
              <button
                type="button"
                id="pagination-prev"
                className="pagination-btn pagination-prev"
                disabled={safePage <= 1}
                onClick={() => handlePageChange(safePage - 1)}
                aria-label="Poprzednia strona"
              >
                ← Poprzednia
              </button>

              <div className="pagination-info" aria-live="polite">
                <span className="pagination-current-page">
                  Strona <strong>{safePage}</strong> z <strong>{totalPages}</strong>
                </span>
                <span className="pagination-range-sub">
                  ({startIndex + 1}–{endIndex} z {profiles.length})
                </span>
              </div>

              <button
                type="button"
                id="pagination-next"
                className="pagination-btn pagination-next"
                disabled={safePage >= totalPages}
                onClick={() => handlePageChange(safePage + 1)}
                aria-label="Następna strona"
              >
                Następna →
              </button>
            </nav>
          )}
        </div>
      )}
      </div>

      {myProfile && (
        <aside className="home-sidebar" aria-label="Twoje dopasowania i profil">
          <section className="side-card" id="matches-summary">
            <h2 className="side-card-title">Dopasowani do Ciebie</h2>
            <div className="match-counts">
              <span className="match-count is-mutual">
                <strong>{matchCounts.mutual}</strong> wymiana 1:1
              </span>
              <span className="match-count">
                <strong>{matchCounts.helps_me}</strong> pomogą Ci
              </span>
              <span className="match-count">
                <strong>{matchCounts.i_help}</strong> Ty pomożesz
              </span>
            </div>
            <p className="side-card-text">
              Wymiana 1:1 pojawia się, gdy ktoś umie to, czego szukasz, i szuka tego, co Ty umiesz.
            </p>
            {onNavigate && (
              <a
                href="/dopasowania"
                id="link-matches"
                className="side-card-link"
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                  e.preventDefault();
                  onNavigate("/dopasowania");
                }}
              >
                Pokaż wszystkie dopasowania →
              </a>
            )}
          </section>

          {completeness.percent < 100 && (
            <section className="side-card" id="profile-completeness">
              <h2 className="side-card-title">Twój profil</h2>
              <div
                className="progress-track"
                role="progressbar"
                aria-valuenow={completeness.percent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Uzupełnienie profilu"
              >
                <div className="progress-fill" style={{ width: `${completeness.percent}%` }} />
              </div>
              <p className="side-card-text">
                Uzupełniony w {completeness.percent}%. Brakuje: {completeness.missing.join(", ")}.
              </p>
              {onNavigate && (
                <a
                  href="/profil"
                  className="side-card-link"
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                    e.preventDefault();
                    onNavigate("/profil");
                  }}
                >
                  Uzupełnij profil →
                </a>
              )}
            </section>
          )}
        </aside>
      )}
      </div>
    </section>
  );
}
