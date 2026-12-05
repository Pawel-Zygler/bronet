import { describe, expect, it } from "vitest";
import { countMatches, matchRelation, profileCompleteness, sortByMatch } from "./matching";

const me = { id: 1, name: "Ja", can_help: ["QA", "excel"], need_help: ["Podatki B2B", "hydraulika"] };
const piotr = { id: 2, can_help: ["podatki b2b"], need_help: ["qa"] };
const kamil = { id: 3, can_help: ["hydraulika"], need_help: ["rower"] };
const adam = { id: 4, can_help: ["rower"], need_help: ["excel"] };
const nikt = { id: 5, can_help: ["gotowanie"], need_help: ["szachy"] };

describe("matchRelation", () => {
  it("rozpoznaje wymianę 1:1, pomoc dla mnie i moją pomoc", () => {
    expect(matchRelation(piotr, me)).toMatchObject({ kind: "mutual", helpsMe: ["podatki b2b"], iHelp: ["qa"] });
    expect(matchRelation(kamil, me).kind).toBe("helps_me");
    expect(matchRelation(adam, me).kind).toBe("i_help");
    expect(matchRelation(nikt, me).kind).toBe("none");
    expect(matchRelation(me, me).kind).toBe("self");
    expect(matchRelation(piotr, null).kind).toBe("none");
  });
});

describe("sortByMatch i countMatches", () => {
  it("ustawia najlepiej dopasowanych na początku i liczy grupy", () => {
    expect(sortByMatch([nikt, adam, kamil, me, piotr], me).map((p) => p.id)).toEqual([1, 2, 3, 4, 5]);
    expect(sortByMatch([nikt, adam], null).map((p) => p.id)).toEqual([5, 4]);
    expect(countMatches([piotr, kamil, adam, nikt], me)).toEqual({ mutual: 1, helps_me: 2, i_help: 2 });
  });
});

describe("profileCompleteness", () => {
  it("liczy procent i brakujące pola", () => {
    expect(profileCompleteness({ name: "A", can_help: ["x"], need_help: [] })).toEqual({
      percent: 33,
      missing: ["miasto", "czego szukasz", "kontakt", "o mnie"],
    });
  });
});
