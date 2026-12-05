import React, { useEffect, useRef, useState } from "react";

// Główne sekcje aplikacji. Społeczność obejmuje ranking, osiągnięcia i księgę Chłopchain.
export const MAIN_SECTIONS = [
  { key: "search", label: "Szukaj", path: "/" },
  { key: "messages", label: "Wiadomości", path: "/wiadomosci" },
  { key: "community", label: "Społeczność", path: "/rankingi" },
];

export function initials(name) {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "?";
  const letters = parts.length === 1 ? parts[0].slice(0, 2) : parts[0][0] + parts[1][0];
  return letters.toUpperCase();
}

function ProfileMenu({ myProfile, onNavigate, onLogout }) {
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onPointerDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setIsOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [isOpen]);

  const go = (e, path) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    setIsOpen(false);
    onNavigate(path);
  };

  const isAdmin = myProfile.role === "admin";

  return (
    <div
      className="profile-menu"
      ref={rootRef}
      onKeyDown={(e) => {
        if (e.key === "Escape" && isOpen) {
          setIsOpen(false);
          rootRef.current?.querySelector("button")?.focus();
        }
      }}
    >
      <button
        type="button"
        id="profile-menu-button"
        className="profile-menu-button"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls="profile-menu-list"
        onClick={() => setIsOpen((v) => !v)}
      >
        <span className="avatar avatar-sm" aria-hidden="true">
          {initials(myProfile.name)}
        </span>
        <span className="profile-menu-name">{myProfile.name}</span>
        {isAdmin && <span className="admin-tag">Admin</span>}
        <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {isOpen && (
        <div className="profile-menu-list" id="profile-menu-list" role="menu" aria-label="Twój profil">
          <a role="menuitem" href={`/profil/${myProfile.id}`} onClick={(e) => go(e, `/profil/${myProfile.id}`)}>
            Mój profil
          </a>
          <a role="menuitem" href="/profil" onClick={(e) => go(e, "/profil")}>
            Edytuj profil
          </a>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setIsOpen(false);
              onLogout();
            }}
          >
            Wyloguj
          </button>
        </div>
      )}
    </div>
  );
}

export function Topbar({
  activeNav,
  myProfile,
  unreadCount = 0,
  onNavigate,
  onLogout,
  isEditorView,
  showMobileSave,
  isSaving,
  mobileHint,
  mobileHintError,
}) {
  const handleLink = (e, path) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <>
      <a href="#app-root" className="skip-link">
        Przejdź do treści
      </a>
      <header className="topbar">
        <div className="topbar-inner">
          <a href="/" className="brand" onClick={(e) => handleLink(e, "/")}>
            bronet
          </a>

          <nav className="desktop-nav" aria-label="Główna nawigacja">
            {MAIN_SECTIONS.map((section) => {
              const isActive = activeNav === section.key;
              return (
                <a
                  key={section.key}
                  href={section.path}
                  id={`nav-link-${section.key}`}
                  aria-current={isActive ? "page" : undefined}
                  className={`nav-link ${isActive ? "is-active" : ""}`}
                  onClick={(e) => handleLink(e, section.path)}
                >
                  {section.label}
                  {section.key === "messages" && unreadCount > 0 && (
                    <span className="nav-badge" aria-label={`${unreadCount} nieprzeczytane`}>
                      {unreadCount}
                    </span>
                  )}
                </a>
              );
            })}
          </nav>

          <div className="topbar-right">
            {myProfile ? (
              <>
                <span className="coin-pill" title="Twój portfel Chłopocoinów">
                  <span className="coin-dot" aria-hidden="true" />
                  {myProfile.chlopocoin_balance || 0} CC
                </span>
                <div className="topbar-profile-desktop">
                  <ProfileMenu myProfile={myProfile} onNavigate={onNavigate} onLogout={onLogout} />
                </div>
              </>
            ) : (
              <a
                href="/profil"
                id="nav-link-login"
                className={`btn btn-primary topbar-login ${activeNav === "profile" ? "is-active" : ""}`}
                aria-current={activeNav === "profile" ? "page" : undefined}
                onClick={(e) => handleLink(e, "/profil")}
              >
                Załóż profil lub zaloguj się
              </a>
            )}

            {isEditorView && (showMobileSave || mobileHint) && (
              <div className="mobile-top-actions">
                <span
                  className={`mobile-save-hint ${mobileHintError ? "is-error" : ""}`}
                  role={mobileHintError ? "alert" : "status"}
                  aria-live={mobileHintError ? "assertive" : "polite"}
                >
                  {mobileHint}
                </span>
                {showMobileSave && (
                  <button
                    type="submit"
                    form="profile-form"
                    className="btn btn-primary mobile-top-save-btn"
                    disabled={isSaving}
                  >
                    Zapisz
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </header>
    </>
  );
}
