import { useState } from 'react';
import { useMatches } from '../hooks/useMatches';
import { usePredictions } from '../hooks/usePredictions';
import { MatchCard } from '../components/Dashboard/MatchCard';
import { PredictionModal } from '../components/Predictions/PredictionModal';
import { LoadingSpinner } from '../components/UI/LoadingSpinner';

export function PredictionsPage() {
  const { matches, loading: matchLoading } = useMatches();
  const { predictions, saving, savePrediction, deletePrediction } = usePredictions();
  const [selectedMatch, setSelectedMatch] = useState(null);
  const [filter,        setFilter]        = useState('upcoming'); // upcoming | predicted | all

  const upcomingMatches = matches.filter((m) => m.status === 'NS');

  const filtered = upcomingMatches.filter((m) => {
    if (filter === 'predicted') return !!predictions[m.id];
    if (filter === 'upcoming')  return !predictions[m.id];
    return true;
  });

  const predicted = upcomingMatches.filter((m) => predictions[m.id]).length;
  const total     = upcomingMatches.length;

  async function handleSave(matchId, home, away) {
    await savePrediction(matchId, home, away);
    setSelectedMatch(null);
  }

  if (matchLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <LoadingSpinner size="lg" />
        <p className="text-gray-400">Chargement des matchs…</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold text-white mb-1">
          Mes <span className="text-gold-500">Pronostics</span>
        </h1>

        {/* Progression */}
        <div className="mt-3 bg-navy-800 rounded-xl p-4 border border-navy-600">
          <div className="flex justify-between text-sm mb-2">
            <span className="text-gray-400">Progression</span>
            <span className="font-bold text-white">{predicted} / {total} matchs</span>
          </div>
          <div className="h-2 bg-navy-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-gold-500 rounded-full transition-all duration-500"
              style={{ width: total ? `${(predicted / total) * 100}%` : '0%' }}
            />
          </div>
          <p className="text-xs text-gray-500 mt-1">
            {total - predicted} match(s) restant(s) à pronostiquer
          </p>
        </div>
      </div>

      {/* Filtres */}
      <div className="flex gap-2 mb-6">
        {[
          { key: 'upcoming',  label: `À pronostiquer (${total - predicted})` },
          { key: 'predicted', label: `Faits (${predicted})` },
          { key: 'all',       label: 'Tous' },
        ].map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
              filter === key
                ? 'bg-gold-500 text-navy-900'
                : 'bg-navy-700 text-gray-400 hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Grille */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-500">
          <p className="text-4xl mb-3">
            {filter === 'predicted' ? '🎉' : '✅'}
          </p>
          <p>
            {filter === 'predicted'
              ? "Vous n'avez pas encore fait de pronostic."
              : filter === 'upcoming'
              ? 'Tous vos pronostics sont à jour !'
              : 'Aucun match à venir.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((match) => (
            <div key={match.id} className="relative">
              <MatchCard
                match={match}
                prediction={predictions[match.id]}
                onPredictClick={setSelectedMatch}
              />
              {predictions[match.id] && (
                <button
                  onClick={() => deletePrediction(match.id)}
                  className="absolute top-2 right-2 text-xs text-gray-600 hover:text-red-400 transition-colors"
                  title="Supprimer ce pronostic"
                >
                  ✕
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {selectedMatch && (
        <PredictionModal
          match={selectedMatch}
          existingPrediction={predictions[selectedMatch.id]}
          onSave={handleSave}
          onClose={() => setSelectedMatch(null)}
          saving={saving}
        />
      )}
    </div>
  );
}
