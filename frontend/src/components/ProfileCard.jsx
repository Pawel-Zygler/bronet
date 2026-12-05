import React, { useMemo } from "react";
import { normalizeText } from "../utils/text";
import { matchRelation } from "../utils/matching";
import { initials } from "./Topbar";

const BADGES = {
  self: { label: "Twój profil", className: "badge-self" },
  mutual: { label: "Wymiana 1:1", className: "badge-mutual" },
  helps_me: { label: "Pomoże Ci", className: "badge-helps-me" },
  i_help: { label: "Pomożesz mu", className: "badge-i-help" },
};

function SkillRow({ label, skills, highlight, highlightClass, onSelect, mode, titlePrefix }) {
  return (
    <div className="card-row">
      <span className="card-row-label">{label}</span>
      <div className="card-row-skills">
        {skills.length > 0 ? (
          skills.map((skill) => {
            const isHighlighted = highlight(skill);
            return (
              <button
                key={skill}
                type="button"
                className={`skill-tag ${isHighlighted ? highlightClass : ""}`}
                title={`${titlePrefix}: ${skill}`}
                onClick={() => onSelect(skill, mode)}
              >
                {skill}
              </button>
            );
          })
        ) : (
          <span className="label-sub">brak wpisanych</span>
        )}
      </div>
    </div>
  );
}

export const ProfileCard = React.memo(function ProfileCard({
  profile,
  myProfile,
  searchQuery,
  searchMode,
  onOpenProfile,
  onSelectSkill,
  onMessage,
}) {
  const { relation, queryTerms } = useMemo(() => {
    const terms = (searchQuery || "")
      .split(",")
      .map((t) => normalizeText(t))
      .filter(Boolean);
    return { relation: matchRelation(profile, myProfile), queryTerms: terms };
  }, [profile, myProfile, searchQuery]);

  const helpsMeSet = new Set(relation.helpsMe.map(normalizeText));
  const iHelpSet = new Set(relation.iHelp.map(normalizeText));
  const matchesQuery = (skill) => queryTerms.some((qt) => normalizeText(skill).includes(qt));

  const handleOpen = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onOpenProfile(profile);
  };

  const badge = BADGES[relation.kind];
  const isSelf = relation.kind === "self";

  return (
    <article className="profile-card">
      <span className="avatar" aria-hidden="true">
        {initials(profile.name)}
      </span>

      <div className="card-main">
        <div className="card-name-group">
          <a href={`/profil/${profile.id}`} className="card-name" onClick={handleOpen}>
            {profile.name}
          </a>
          {profile.location_name && <span className="card-city">{profile.location_name}</span>}
          {badge && <span className={`badge ${badge.className}`}>{badge.label}</span>}
          {profile.chlopocoin_balance > 0 && (
            <span className="coin-pill coin-pill-sm" title="Chłopocoiny za potwierdzone pomoce">
              <span className="coin-dot" aria-hidden="true" />
              {profile.chlopocoin_balance} CC
            </span>
          )}
          {profile.is_test && (
            <span className="badge badge-test" title="Profil testowy, nie należy do prawdziwego użytkownika">
              testowy
            </span>
          )}
        </div>

        {profile.bio && <p className="card-bio">{profile.bio}</p>}

        <div className="card-rows">
          <SkillRow
            label="Pomoże w"
            skills={profile.can_help || []}
            highlight={(s) => (searchMode !== "need_help" && matchesQuery(s)) || helpsMeSet.has(normalizeText(s))}
            highlightClass="is-highlighted"
            onSelect={onSelectSkill}
            mode="can_help"
            titlePrefix="Szukaj osób, które pomogą w"
          />
          <SkillRow
            label="Szuka"
            skills={profile.need_help || []}
            highlight={(s) => (searchMode !== "can_help" && matchesQuery(s)) || iHelpSet.has(normalizeText(s))}
            highlightClass="is-need-highlighted"
            onSelect={onSelectSkill}
            mode="need_help"
            titlePrefix="Szukaj osób, które szukają pomocy z"
          />
        </div>
      </div>

      <div className="card-actions">
        {!isSelf && onMessage && (
          <button type="button" className="btn btn-primary btn-sm card-message-btn" onClick={() => onMessage(profile)}>
            Napisz
          </button>
        )}
        <a href={`/profil/${profile.id}`} className="btn btn-secondary btn-sm card-open-link" onClick={handleOpen}>
          {isSelf ? "Mój profil" : "Profil"}
        </a>
      </div>
    </article>
  );
});
