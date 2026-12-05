import React, { startTransition, useCallback, useEffect, useRef, useState } from "react";
import { apiGet, apiSend } from "./api";
import { MobileNav } from "./components/MobileNav";
import { Topbar } from "./components/Topbar";
import { WowAchievementNotification } from "./components/WowAchievementNotification";
import { CommunityView } from "./views/CommunityView";
import { HomeView } from "./views/HomeView";
import { MatchingView } from "./views/MatchingView";
import { MessagesView } from "./views/MessagesView";
import { ProfileDetailView } from "./views/ProfileDetailView";
import { ProfileEditorView } from "./views/ProfileEditorView";

const STORAGE_KEY_MY_PROFILE = "bronet_my_profile_id";
const STORAGE_KEY_MY_PROFILE_CACHE = "bronet_my_profile_cache";
const STORAGE_KEY_COMPACT_VIEW = "bronet_compact_view";

function loadStoredProfile() {
  try {
    const savedId = Number(localStorage.getItem(STORAGE_KEY_MY_PROFILE)) || null;
    if (!savedId) return null;
    const raw = localStorage.getItem(STORAGE_KEY_MY_PROFILE_CACHE);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.id === savedId ? parsed : null;
  } catch (_) {
    return null;
  }
}

// Trzy główne sekcje (Szukaj, Wiadomości, Społeczność) plus profil. Stare adresy zakładek
// społeczności zostają jako adresy jej podzakładek.
export function parseRoute(pathname) {
  if (pathname === "/profil") {
    return { view: "editor", nav: "profile", profileId: null };
  }
  if (pathname === "/dopasowania") {
    return { view: "matches", nav: "search", profileId: null };
  }
  if (pathname === "/wiadomosci") {
    return { view: "messages", nav: "messages", profileId: null };
  }
  if (pathname === "/chlopchain" || pathname === "/statystyki" || pathname === "/mapa") {
    return { view: "community", tab: "chlopchain", nav: "community", profileId: null };
  }
  if (pathname === "/rankingi" || pathname === "/ranking" || pathname === "/spolecznosc") {
    return { view: "community", tab: "rankings", nav: "community", profileId: null };
  }
  if (pathname === "/osiagniecia" || pathname === "/achievements") {
    return { view: "community", tab: "achievements", nav: "community", profileId: null };
  }
  const match = pathname.match(/^\/profil\/(\d+)$/);
  if (match) {
    return { view: "detail", nav: "search", profileId: Number(match[1]) };
  }
  return { view: "home", nav: "search", profileId: null };
}

export function App() {
  const [pathname, setPathname] = useState(() => window.location.pathname);
  const route = parseRoute(pathname);

  const [myProfile, setMyProfileState] = useState(() => loadStoredProfile());
  const [profileSyncVersion, setProfileSyncVersion] = useState(0);
  const [sessionPasswords, setSessionPasswords] = useState({});

  const [skillsCatalog, setSkillsCatalog] = useState({
    all: [],
    can_help: [],
    need_help: [],
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [searchMode, setSearchMode] = useState("all");
  const [profiles, setProfiles] = useState([]);
  const [profilesCache, setProfilesCache] = useState({});
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [searchRefreshTick, setSearchRefreshTick] = useState(0);
  const [immediateSearchTick, setImmediateSearchTick] = useState(0);

  const [dmUnreadCount, setDmUnreadCount] = useState(0);
  const [directPartner, setDirectPartner] = useState(null);

  const [isCompactView, setIsCompactView] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_COMPACT_VIEW) === "true";
    } catch (_) {
      return false;
    }
  });

  const handleToggleCompactView = useCallback(() => {
    setIsCompactView((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEY_COMPACT_VIEW, String(next));
      } catch (_) {}
      return next;
    });
  }, []);

  // Mobile sticky save bar state
  const [showMobileSave, setShowMobileSave] = useState(Boolean(myProfile));
  const [isSaving, setIsSaving] = useState(false);
  const [mobileHint, setMobileHint] = useState("");
  const [mobileHintError, setMobileHintError] = useState(false);
  const mobileHintTimerRef = useRef(null);

  // Id aktualnie zalogowanego profilu, aktualizowane synchronicznie. Pozwala odrzucić
  // odpowiedzi z odświeżania profilu, które wróciły już po wylogowaniu lub zmianie konta.
  const myProfileIdRef = useRef(myProfile ? myProfile.id : null);

  const setMyProfile = useCallback((profile, syncEditor = true) => {
    myProfileIdRef.current = profile && profile.id ? profile.id : null;
    if (profile && profile.id) {
      localStorage.setItem(STORAGE_KEY_MY_PROFILE, String(profile.id));
      try {
        localStorage.setItem(STORAGE_KEY_MY_PROFILE_CACHE, JSON.stringify(profile));
      } catch (_) {
        // ignore quota errors
      }
      setMyProfileState(profile);
      setProfilesCache((prev) => ({ ...prev, [profile.id]: profile }));
    } else {
      localStorage.removeItem(STORAGE_KEY_MY_PROFILE);
      localStorage.removeItem(STORAGE_KEY_MY_PROFILE_CACHE);
      setMyProfileState(null);
    }
    if (syncEditor) {
      setProfileSyncVersion((v) => v + 1);
    }
  }, []);

  const handleStatusChange = useCallback((message, isError = false, mobileShort = null) => {
    clearTimeout(mobileHintTimerRef.current);
    if (!message) {
      setMobileHint("");
      setMobileHintError(false);
      return;
    }
    const fallbackShort = isError ? (message.length > 16 ? "Sprawdź błędy" : message) : "Zapisano ✓";
    setMobileHint(mobileShort || fallbackShort);
    setMobileHintError(Boolean(isError));
    if (!isError) {
      mobileHintTimerRef.current = setTimeout(() => {
        setMobileHint("");
      }, 3000);
    }
  }, []);

  // Zakładka, którą ma otworzyć widok profilu (np. portfel z edytora).
  const [detailInitialTab, setDetailInitialTab] = useState(null);

  const navigate = useCallback((nextPath) => {
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, "", nextPath);
    }
    if (nextPath === "/profil") {
      setMobileHint("");
      setMobileHintError(false);
    }
    startTransition(() => {
      setPathname(nextPath);
    });
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      startTransition(() => {
        setPathname(window.location.pathname);
      });
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    if (pathname === "/mapa" || pathname === "/statystyki") {
      window.history.replaceState({}, "", "/chlopchain");
      setPathname("/chlopchain");
    } else if (pathname === "/spolecznosc") {
      window.history.replaceState({}, "", "/rankingi");
      setPathname("/rankingi");
    }
  }, [pathname]);

  // „Napisz” na profilu otwiera rozmowę na stronie Wiadomości.
  useEffect(() => {
    const onOpenDm = (e) => {
      if (e.detail && e.detail.id) {
        setDirectPartner({
          id: e.detail.id,
          name: e.detail.name,
          location_name: e.detail.location_name,
        });
        navigate("/wiadomosci");
      }
    };
    window.addEventListener("bronet_open_dm", onOpenDm);
    return () => window.removeEventListener("bronet_open_dm", onOpenDm);
  }, [navigate]);

  // Licznik nieprzeczytanych prywatnych wiadomości przy pozycji „Wiadomości” w menu.
  const myProfileId = myProfile ? myProfile.id : null;
  useEffect(() => {
    if (!myProfileId) {
      setDmUnreadCount(0);
      return undefined;
    }
    let cancelled = false;
    const load = () => {
      if (typeof document !== "undefined" && document.hidden) return;
      apiGet("/api/dm/unread-count")
        .then((res) => {
          if (!cancelled && res && typeof res.unread_count === "number") {
            setDmUnreadCount(res.unread_count);
          }
        })
        .catch(() => {});
    };
    load();
    const timer = setInterval(load, 15000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [myProfileId, pathname]);

  // Initial boot: fetch skills catalog + active profile in parallel
  useEffect(() => {
    const savedId = Number(localStorage.getItem(STORAGE_KEY_MY_PROFILE)) || null;

    apiGet("/api/skills")
      .then((cat) => setSkillsCatalog(cat))
      .catch(() => {});

    if (savedId) {
      // Zalogowany profil potwierdza serwer na podstawie ciasteczka sesji
      apiGet("/api/profiles/me")
        .then((p) => {
          if (myProfileIdRef.current !== savedId) return;
          setMyProfile(p, true);
        })
        .catch(() => {
          if (myProfileIdRef.current !== savedId) return;
          setMyProfile(null, true);
        });
    }
  }, [setMyProfile]);

  // Reactive search with AbortController (0ms when Enter pressed, 100ms debounce while typing)
  const prevImmediateRef = useRef(0);
  const activeReqIdRef = useRef(0);
  useEffect(() => {
    const trimmed = searchQuery.trim();
    const isImmediate = immediateSearchTick !== prevImmediateRef.current;
    prevImmediateRef.current = immediateSearchTick;
    const reqId = ++activeReqIdRef.current;

    const controller = new AbortController();
    setSearchError("");

    const delay = isImmediate || !trimmed ? 0 : 100;
    const timer = setTimeout(() => {
      setIsSearching(true);
      const url = trimmed
        ? `/api/profiles?q=${encodeURIComponent(trimmed)}&mode=${encodeURIComponent(searchMode)}`
        : `/api/profiles?mode=${encodeURIComponent(searchMode)}`;
      apiGet(url, controller.signal)
        .then((list) => {
          if (reqId !== activeReqIdRef.current) return;
          setProfiles(Array.isArray(list) ? list : []);
          setProfilesCache((prev) => {
            const next = { ...prev };
            if (Array.isArray(list)) {
              list.forEach((p) => {
                next[p.id] = p;
              });
            }
            return next;
          });
        })
        .catch((err) => {
          if (reqId !== activeReqIdRef.current) return;
          if (err.name !== "AbortError") {
            setSearchError(err.message || "Błąd wyszukiwania");
          }
        })
        .finally(() => {
          if (reqId === activeReqIdRef.current) {
            setIsSearching(false);
          }
        });
    }, delay);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery, searchMode, searchRefreshTick, immediateSearchTick]);

  const handleSearchChange = useCallback((nextQuery, nextMode) => {
    setSearchQuery(nextQuery);
    if (nextMode) {
      setSearchMode(nextMode);
    }
  }, []);

  const handleSearchSubmit = useCallback(() => {
    setImmediateSearchTick((t) => t + 1);
  }, []);

  const handleOpenProfile = useCallback(
    (profileOrId) => {
      if (!profileOrId) return;
      const id = typeof profileOrId === "object" ? profileOrId.id : Number(profileOrId);
      if (id) {
        if (typeof profileOrId === "object") {
          setProfilesCache((prev) => ({ ...prev, [id]: profileOrId }));
        }
        navigate(`/profil/${id}`);
      }
    },
    [navigate]
  );

  // „Napisz” z karty: zalogowany przechodzi do rozmowy, gość do zakładania profilu.
  const handleMessage = useCallback(
    (profile) => {
      if (!profile) return;
      if (!myProfileIdRef.current) {
        navigate("/profil");
        return;
      }
      setDirectPartner({ id: profile.id, name: profile.name, location_name: profile.location_name });
      navigate("/wiadomosci");
    },
    [navigate]
  );

  const handleCacheProfile = useCallback((profile) => {
    if (profile && profile.id) {
      setProfilesCache((prev) => ({ ...prev, [profile.id]: profile }));
    }
  }, []);

  const handleSaveSessionPassword = useCallback((profileId, pw) => {
    setSessionPasswords((prev) => ({ ...prev, [profileId]: pw }));
  }, []);

  const handleProfileSaved = useCallback(
    async (saved) => {
      setMyProfile(saved, false);
      setSearchRefreshTick((t) => t + 1);
      try {
        const cat = await apiGet("/api/skills");
        setSkillsCatalog(cat);
      } catch (_) {
        // ignore background catalog refresh errors
      }
    },
    [setMyProfile]
  );

  const handleProfileLoggedIn = useCallback(
    (found) => {
      setMyProfile(found, true);
    },
    [setMyProfile]
  );

  const handleLogout = useCallback(() => {
    apiSend("/api/profiles/logout", "POST").catch(() => {});
    setSessionPasswords({});
    setMyProfile(null, true);
    if (window.location.pathname === "/profil") {
      handleStatusChange("Wylogowano z profilu.", false, "Wylogowano");
    }
  }, [setMyProfile, handleStatusChange]);

  const handleProfileDeleted = useCallback(
    async (deletedId) => {
      setSessionPasswords({});
      setProfiles((prev) => prev.filter((p) => p.id !== deletedId));
      setProfilesCache((prev) => {
        const next = { ...prev };
        delete next[deletedId];
        return next;
      });
      setMyProfile(null, true);
      setSearchRefreshTick((t) => t + 1);
      try {
        const cat = await apiGet("/api/skills");
        setSkillsCatalog(cat);
      } catch (_) {
        // ignore background catalog refresh errors
      }
    },
    [setMyProfile]
  );

  const handleJumpToSkillSearch = useCallback(
    (skill, mode) => {
      setSearchQuery(skill);
      setSearchMode(mode || "all");
      setImmediateSearchTick((t) => t + 1);
      navigate("/");
    },
    [navigate]
  );

  return (
    <>
      <Topbar
        activeNav={route.nav}
        myProfile={myProfile}
        onNavigate={navigate}
        onLogout={handleLogout}
        isEditorView={route.view === "editor"}
        showMobileSave={showMobileSave}
        isSaving={isSaving}
        mobileHint={mobileHint}
        mobileHintError={mobileHintError}
        unreadCount={dmUnreadCount}
      />

      <main
        className={`container ${
          route.view === "community" && route.tab === "chlopchain"
            ? "container-wide"
            : route.view === "messages"
              ? "container-messages"
              : ""
        }`}
        id="app-root"
        tabIndex={-1}
      >
        {route.view === "home" && (
          <HomeView
            searchQuery={searchQuery}
            searchMode={searchMode}
            skillsCatalog={skillsCatalog}
            profiles={profiles}
            isSearching={isSearching}
            searchError={searchError}
            myProfile={myProfile}
            isCompactView={isCompactView}
            onToggleCompactView={handleToggleCompactView}
            onSearchChange={handleSearchChange}
            onSearchSubmit={handleSearchSubmit}
            onOpenProfile={handleOpenProfile}
            onNavigate={navigate}
            onMessage={handleMessage}
          />
        )}

        {route.view === "matches" && (
          <MatchingView
            myProfile={myProfile}
            isCompactView={isCompactView}
            onToggleCompactView={handleToggleCompactView}
            onOpenProfile={handleOpenProfile}
            onNavigate={navigate}
            profiles={profiles}
          />
        )}

        {route.view === "community" && (
          <CommunityView
            tab={route.tab}
            myProfile={myProfile}
            onOpenProfile={handleOpenProfile}
            onNavigate={navigate}
          />
        )}

        {route.view === "messages" && (
          <MessagesView
            myProfile={myProfile}
            directPartner={directPartner}
            onClearDirectPartner={() => setDirectPartner(null)}
            onOpenProfile={handleOpenProfile}
            onNavigate={navigate}
          />
        )}

        {route.view === "editor" && (
          <ProfileEditorView
            myProfile={myProfile}
            profileSyncVersion={profileSyncVersion}
            sessionPasswords={sessionPasswords}
            skillsCatalog={skillsCatalog}
            onSaveSessionPassword={handleSaveSessionPassword}
            onProfileSaved={handleProfileSaved}
            onProfileLoggedIn={handleProfileLoggedIn}
            onProfileDeleted={handleProfileDeleted}
            onLogout={handleLogout}
            onStatusChange={handleStatusChange}
            onSavingChange={setIsSaving}
            onShowMobileSaveChange={setShowMobileSave}
            onOpenWallet={(id) => {
              setDetailInitialTab("wallet");
              navigate(`/profil/${id}`);
            }}
          />
        )}

        {route.view === "detail" && route.profileId && (
          <ProfileDetailView
            profileId={route.profileId}
            cachedProfile={profilesCache[route.profileId] || null}
            myProfile={myProfile}
            sessionPasswords={sessionPasswords}
            onCacheProfile={handleCacheProfile}
            onBackToSearch={() => navigate("/")}
            onJumpToSkillSearch={handleJumpToSkillSearch}
            onOpenProfile={handleOpenProfile}
            onNavigate={navigate}
            initialTab={detailInitialTab}
            onInitialTabUsed={() => setDetailInitialTab(null)}
            onRefreshMyProfile={() => {
              if (myProfile && myProfile.id) {
                const requestedId = myProfile.id;
                apiGet(`/api/profiles/${requestedId}`)
                  .then((fresh) => {
                    if (myProfileIdRef.current !== requestedId) return;
                    setMyProfile(fresh, false);
                  })
                  .catch(() => {});
              }
            }}
          />
        )}
      </main>

      <WowAchievementNotification myProfile={myProfile} onNavigate={navigate} />

      <MobileNav activeNav={route.nav} myProfile={myProfile} unreadCount={dmUnreadCount} onNavigate={navigate} />
    </>
  );
}
