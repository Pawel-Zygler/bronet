import React from "react";

const ICONS = {
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </>
  ),
  messages: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />,
  community: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </>
  ),
  profile: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1" />
    </>
  ),
};

export function MobileNav({ activeNav, myProfile, unreadCount = 0, onNavigate }) {
  const handleLink = (e, path) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigate(path);
  };

  const items = [
    { key: "search", label: "Szukaj", path: "/" },
    { key: "messages", label: "Wiadomości", path: "/wiadomosci" },
    { key: "community", label: "Społeczność", path: "/rankingi" },
    { key: "profile", label: "Profil", path: "/profil" },
  ];

  return (
    <nav className="mobile-bottom-nav" aria-label="Nawigacja mobilna">
      {items.map((item) => {
        const isActive = activeNav === item.key;
        return (
          <a
            key={item.key}
            href={item.path}
            id={`mobile-nav-link-${item.key}`}
            aria-current={isActive ? "page" : undefined}
            className={`mobile-nav-item ${isActive ? "is-active" : ""}`}
            onClick={(e) => handleLink(e, item.path)}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={isActive ? 2.2 : 1.8} aria-hidden="true">
              {ICONS[item.key]}
            </svg>
            <span>{item.key === "profile" && myProfile ? "Profil" : item.label}</span>
            {item.key === "messages" && unreadCount > 0 && (
              <span className="mobile-nav-badge" aria-label={`${unreadCount} nieprzeczytane`}>
                {unreadCount}
              </span>
            )}
          </a>
        );
      })}
    </nav>
  );
}
