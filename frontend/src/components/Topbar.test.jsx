// @vitest-environment jsdom
import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Topbar, initials } from "./Topbar";
import { parseRoute } from "../App";

afterEach(cleanup);

describe("parseRoute: nowe sekcje", () => {
  it("przypisuje stare adresy do sekcji Społeczność i Szukaj", () => {
    expect(parseRoute("/rankingi")).toMatchObject({ view: "community", tab: "rankings", nav: "community" });
    expect(parseRoute("/osiagniecia")).toMatchObject({ view: "community", tab: "achievements" });
    expect(parseRoute("/chlopchain")).toMatchObject({ view: "community", tab: "chlopchain" });
    expect(parseRoute("/dopasowania")).toMatchObject({ view: "matches", nav: "search" });
    expect(parseRoute("/wiadomosci")).toMatchObject({ view: "messages", nav: "messages" });
    expect(parseRoute("/profil/7")).toMatchObject({ view: "detail", profileId: 7 });
  });
});

describe("Topbar", () => {
  it("pokazuje 3 sekcje i licznik nieprzeczytanych", () => {
    render(<Topbar activeNav="search" myProfile={null} unreadCount={3} onNavigate={() => {}} onLogout={() => {}} />);
    const nav = screen.getByRole("navigation", { name: "Główna nawigacja" });
    expect(nav.querySelectorAll("a")).toHaveLength(3);
    expect(screen.getByLabelText("3 nieprzeczytane")).toBeTruthy();
    expect(screen.getByText("Załóż profil lub zaloguj się")).toBeTruthy();
  });

  it("menu profilu prowadzi do profilu i wylogowuje", () => {
    const onNavigate = vi.fn();
    const onLogout = vi.fn();
    const me = { id: 5, name: "Tomek Nowak", chlopocoin_balance: 2 };
    render(<Topbar activeNav="search" myProfile={me} onNavigate={onNavigate} onLogout={onLogout} />);

    expect(screen.getByText("2 CC")).toBeTruthy();
    const button = screen.getByRole("button", { name: /Tomek Nowak/ });
    expect(button.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(button);
    fireEvent.click(screen.getByRole("menuitem", { name: "Mój profil" }));
    expect(onNavigate).toHaveBeenCalledWith("/profil/5");

    fireEvent.click(button);
    fireEvent.click(screen.getByRole("menuitem", { name: "Wyloguj" }));
    expect(onLogout).toHaveBeenCalled();
  });

  it("robi inicjały z imienia", () => {
    expect(initials("Tomek Nowak")).toBe("TN");
    expect(initials("Piotr")).toBe("PI");
    expect(initials("")).toBe("?");
  });
});
