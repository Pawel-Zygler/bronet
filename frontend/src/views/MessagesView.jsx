import React from "react";
import { GlobalChat } from "../components/GlobalChat";

// Wiadomości: Chłopczat i prywatne rozmowy jako zwykła strona zamiast pływającego okna.
export function MessagesView({ myProfile, directPartner, onClearDirectPartner, onOpenProfile, onNavigate }) {
  return (
    <section className="messages-view view-animate" aria-labelledby="messages-heading">
      <header className="page-header page-header-compact">
        <h1 id="messages-heading" className="page-title">
          Wiadomości
        </h1>
        {!myProfile && (
          <p className="page-lead">
            Chłopczat jest otwarty dla wszystkich. Prywatne wiadomości wymagają{" "}
            <a
              href="/profil"
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                e.preventDefault();
                onNavigate("/profil");
              }}
            >
              profilu
            </a>
            .
          </p>
        )}
      </header>
      <GlobalChat
        variant="page"
        myProfile={myProfile}
        onOpenProfile={onOpenProfile}
        directPartner={directPartner}
        onClearDirectPartner={onClearDirectPartner}
      />
    </section>
  );
}
