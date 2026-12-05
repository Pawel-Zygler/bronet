import { computeOverlapSet, normalizeText } from "./text";

// Relacja między profilem a zalogowanym chłopem: w czym on pomoże mnie i w czym ja pomogę jemu.
export function matchRelation(profile, myProfile) {
  if (!profile || !myProfile || profile.id === myProfile.id) {
    return { helpsMe: [], iHelp: [], kind: profile && myProfile && profile.id === myProfile.id ? "self" : "none" };
  }
  const myNeeds = computeOverlapSet(myProfile.need_help);
  const mySkills = computeOverlapSet(myProfile.can_help);
  const helpsMe = (profile.can_help || []).filter((s) => myNeeds.has(normalizeText(s)));
  const iHelp = (profile.need_help || []).filter((s) => mySkills.has(normalizeText(s)));
  let kind = "none";
  if (helpsMe.length && iHelp.length) kind = "mutual";
  else if (helpsMe.length) kind = "helps_me";
  else if (iHelp.length) kind = "i_help";
  return { helpsMe, iHelp, kind };
}

const KIND_ORDER = { self: 0, mutual: 1, helps_me: 2, i_help: 3, none: 4 };

// Najpierw własny profil i najlepiej dopasowani; w obrębie grupy zostaje kolejność z serwera.
export function sortByMatch(profiles, myProfile) {
  if (!myProfile || !Array.isArray(profiles)) return profiles || [];
  return profiles
    .map((p, index) => ({ p, index, rank: KIND_ORDER[matchRelation(p, myProfile).kind] }))
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .map((x) => x.p);
}

export function countMatches(profiles, myProfile) {
  const counts = { mutual: 0, helps_me: 0, i_help: 0 };
  if (!myProfile) return counts;
  (profiles || []).forEach((p) => {
    const { helpsMe, iHelp } = matchRelation(p, myProfile);
    if (helpsMe.length && iHelp.length) counts.mutual += 1;
    if (helpsMe.length) counts.helps_me += 1;
    if (iHelp.length) counts.i_help += 1;
  });
  return counts;
}

// Ile pól profilu jest uzupełnionych (imię, miasto, umiem, szukam, kontakt, o mnie).
export function profileCompleteness(profile) {
  if (!profile) return { percent: 0, missing: [] };
  const checks = [
    ["imię", Boolean(profile.name)],
    ["miasto", Boolean(profile.location_name)],
    ["w czym pomagasz", (profile.can_help || []).length > 0],
    ["czego szukasz", (profile.need_help || []).length > 0],
    ["kontakt", Boolean(profile.contact)],
    ["o mnie", Boolean(profile.bio)],
  ];
  const done = checks.filter(([, ok]) => ok).length;
  return {
    percent: Math.round((done / checks.length) * 100),
    missing: checks.filter(([, ok]) => !ok).map(([label]) => label),
  };
}
