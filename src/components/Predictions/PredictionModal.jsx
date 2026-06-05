import { useState, useEffect } from 'react';
import { format, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';

function ScoreInput({ value, onChange }) {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => onChange(Math.max(0, value - 1))}
        className="h-9 w-9 rounded-lg bg-navy-600 text-white font-bold hover:bg-navy-500 transition-colors text-lg"
      >
        −
      </button>
      <span className="w-10 text-center text-2xl font-extrabold text-white tabular-nums">
        {value}
      </span>
      <button
        type="button"
        onClick={() => onChange(Math.min(20, value + 1))}
        className="h-9 w-9 rounded-lg bg-navy-600 text-white font-bold hover:bg-navy-500 transition-colors text-lg"
      >
        +
      </button>
    </div>
  );
}

export function PredictionModal({ match, existingPrediction, onSave, onClose, saving }) {
  const [homeScore, setHomeScore] = useState(existingPrediction?.home_score ?? 1);
  const [awayScore, setAwayScore] = useState(existingPrediction?.away_score ?? 1);

  useEffect(() => {
    setHomeScore(existingPrediction?.home_score ?? 1);
    setAwayScore(existingPrediction?.away_score ?? 1);
  }, [existingPrediction]);

  if (!match) return null;

  let matchDate = null;
  try { matchDate = parseISO(match.date); } catch (_) {}

  function getResultLabel() {
    if (homeScore > awayScore) return `Victoire ${match.homeTeam}`;
    if (awayScore > homeScore) return `Victoire ${match.awayTeam}`;
    return 'Match nul';
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-navy-800 rounded-2xl shadow-2xl border border-navy-600 w-full max-w-md">
        {/* Header */}
        <div className="flex justify-between items-center p-5 border-b border-navy-700">
          <h2 className="font-bold text-white text-lg">Mon pronostic</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-2xl leading-none">×</button>
        </div>

        <div className="p-5">
          {/* Infos du match */}
          <p className="text-center text-xs text-gray-400 mb-4">
            {matchDate ? format(matchDate, "EEEE d MMMM · HH'h'mm", { locale: fr }) : ''}
          </p>

          {/* Saisie score */}
          <div className="flex items-center justify-center gap-4 py-4">
            <div className="flex flex-col items-center gap-2 w-28">
              <img src={match.homeLogo} alt={match.homeTeam} className="h-12 w-12 object-contain" />
              <span className="text-sm font-semibold text-white text-center">{match.homeTeam}</span>
              <ScoreInput value={homeScore} onChange={setHomeScore} />
            </div>

            <div className="text-3xl font-bold text-gray-500 pb-6">:</div>

            <div className="flex flex-col items-center gap-2 w-28">
              <img src={match.awayLogo} alt={match.awayTeam} className="h-12 w-12 object-contain" />
              <span className="text-sm font-semibold text-white text-center">{match.awayTeam}</span>
              <ScoreInput value={awayScore} onChange={setAwayScore} />
            </div>
          </div>

          {/* Résultat prédit */}
          <div className="text-center my-3">
            <span className={`inline-block px-3 py-1 rounded-full text-sm font-bold ${
              homeScore > awayScore ? 'bg-blue-900/50 text-blue-300' :
              awayScore > homeScore ? 'bg-purple-900/50 text-purple-300' :
              'bg-gray-700 text-gray-300'
            }`}>
              {getResultLabel()}
            </span>
          </div>

          {/* Rappel du barème */}
          <div className="bg-navy-700 rounded-lg p-3 text-xs text-gray-400 mb-4 space-y-1">
            <p><span className="text-green-400 font-bold">3 pts</span> — Score exact</p>
            <p><span className="text-blue-400 font-bold">1 pt</span> — Bon résultat (victoire/nul)</p>
            <p><span className="text-red-400 font-bold">0 pt</span> — Mauvais résultat</p>
          </div>

          {/* Boutons */}
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-navy-600 text-gray-400 hover:text-white hover:border-gray-500 text-sm font-medium transition-colors"
            >
              Annuler
            </button>
            <button
              onClick={() => onSave(match.id, homeScore, awayScore)}
              disabled={saving}
              className="flex-1 py-2.5 rounded-xl bg-gold-500 text-navy-900 font-bold text-sm hover:bg-gold-400 transition-colors disabled:opacity-50"
            >
              {saving ? 'Enregistrement…' : existingPrediction ? 'Modifier' : 'Valider'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
