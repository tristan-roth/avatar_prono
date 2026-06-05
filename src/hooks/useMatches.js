import { useEffect, useState } from 'react';

// Regroupements de phases par round name (API Football)
const PHASE_ORDER = [
  'Group Stage',
  'Round of 32',
  'Round of 16',
  'Quarter-finals',
  'Semi-finals',
  '3rd Place Final',
  'Final',
];

function normalizeMatch(raw) {
  return {
    id:        String(raw.fixture.id),
    date:      raw.fixture.date,
    status:    raw.fixture.status.short,   // NS, 1H, HT, 2H, FT, AET, PEN, PST, CANC
    round:     raw.league.round,
    homeTeam:  raw.teams.home.name,
    homeLogo:  raw.teams.home.logo,
    awayTeam:  raw.teams.away.name,
    awayLogo:  raw.teams.away.logo,
    homeScore: raw.goals.home,             // null si pas commencé
    awayScore: raw.goals.away,
    venue:     raw.fixture.venue?.name,
    city:      raw.fixture.venue?.city,
  };
}

function groupByPhase(matches) {
  const groups = {};
  for (const m of matches) {
    const key = m.round || 'Autre';
    if (!groups[key]) groups[key] = [];
    groups[key].push(m);
  }
  // Trier les matchs dans chaque groupe par date
  Object.values(groups).forEach((arr) =>
    arr.sort((a, b) => new Date(a.date) - new Date(b.date))
  );
  // Retourner dans l'ordre défini
  const ordered = [];
  for (const phase of PHASE_ORDER) {
    const key = Object.keys(groups).find((k) => k.includes(phase));
    if (key) ordered.push({ phase: key, matches: groups[key] });
  }
  // Ajouter les phases non reconnues à la fin
  for (const [phase, matches] of Object.entries(groups)) {
    if (!ordered.find((o) => o.phase === phase)) {
      ordered.push({ phase, matches });
    }
  }
  return ordered;
}

export function useMatches() {
  const [matches,   setMatches]   = useState([]);
  const [grouped,   setGrouped]   = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState(null);
  const [lastFetch, setLastFetch] = useState(null);

  async function fetchMatches() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/get-matches');
      if (!res.ok) throw new Error(`Erreur serveur : ${res.status}`);
      const { matches: raw } = await res.json();
      const normalized = raw.map(normalizeMatch);
      setMatches(normalized);
      setGrouped(groupByPhase(normalized));
      setLastFetch(new Date());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchMatches();
  }, []);

  return { matches, grouped, loading, error, lastFetch, refetch: fetchMatches };
}
