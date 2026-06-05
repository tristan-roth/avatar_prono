import { useState } from 'react';
import { useMatches } from '../hooks/useMatches';
import { usePredictions } from '../hooks/usePredictions';
import { MatchCard } from '../components/Dashboard/MatchCard';
import { PredictionModal } from '../components/Predictions/PredictionModal';
import { LoadingSpinner } from '../components/UI/LoadingSpinner';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

export function DashboardPage() {
  const { grouped, loading, error, lastFetch, refetch } = useMatches();
  const { predictions, saving, savePrediction } = usePredictions();
  const [selectedMatch, setSelectedMatch] = useState(null);
  const [filterPhase,   setFilterPhase]   = useState('all');
  const [saveError,     setSaveError]     = useState('');

  async function handleSave(matchId, home, away) {
    try {
      setSaveError('');
      await savePrediction(matchId, home, away);
      setSelectedMatch(null);
    } catch (err) {
      setSaveError(err.message);
    }
  }

  const allPhases = grouped.map((g) => g.phase);

  const displayedGroups = filterPhase === 'all'
    ? grouped
    : grouped.filter((g) => g.phase === filterPhase);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <LoadingSpinner size="lg" />
        <p className="text-gray-400">Chargement des matchs…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-md mx-auto py-16 text-center">
        <p className="text-5xl mb-4">⚠️</p>
        <p className="text-red-400 font-semibold mb-2">Impossible de charger les matchs</p>
        <p className="text-gray-500 text-sm mb-6">{error}</p>
        <button onClick={refetch} className="px-6 py-2 bg-gold-500 text-navy-900 font-bold rounded-xl hover:bg-gold-400 transition-colors">
          Réessayer
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-white">
            Matchs <span className="text-gold-500">Coupe du Monde 2026</span>
          </h1>
          {lastFetch && (
            <p className="text-xs text-gray-500 mt-0.5">
              Mis à jour : {format(lastFetch, "HH'h'mm", { locale: fr })}
            </p>
          )}
        </div>
        <button
          onClick={refetch}
          className="self-start sm:self-auto px-4 py-2 text-xs border border-navy-600 text-gray-400 hover:text-white hover:border-gray-500 rounded-lg transition-colors"
        >
          ↻ Actualiser
        </button>
      </div>

      {/* Filtres par phase */}
      {allPhases.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-2 mb-6 scrollbar-hide">
          <button
            onClick={() => setFilterPhase('all')}
            className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
              filterPhase === 'all' ? 'bg-gold-500 text-navy-900' : 'bg-navy-700 text-gray-400 hover:text-white'
            }`}
          >
            Tous
          </button>
          {allPhases.map((p) => (
            <button
              key={p}
              onClick={() => setFilterPhase(p)}
              className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                filterPhase === p ? 'bg-gold-500 text-navy-900' : 'bg-navy-700 text-gray-400 hover:text-white'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      )}

      {/* Groupes de matchs */}
      {displayedGroups.length === 0 ? (
        <div className="text-center py-16 text-gray-500">
          <p className="text-4xl mb-3">📅</p>
          <p>Aucun match disponible pour le moment.</p>
        </div>
      ) : (
        displayedGroups.map(({ phase, matches }) => (
          <section key={phase} className="mb-8">
            <h2 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-3 flex items-center gap-2">
              <span className="h-px flex-1 bg-navy-700" />
              {phase}
              <span className="h-px flex-1 bg-navy-700" />
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {matches.map((match) => (
                <MatchCard
                  key={match.id}
                  match={match}
                  prediction={predictions[match.id]}
                  onPredictClick={setSelectedMatch}
                />
              ))}
            </div>
          </section>
        ))
      )}

      {/* Modale de pronostic */}
      {selectedMatch && (
        <PredictionModal
          match={selectedMatch}
          existingPrediction={predictions[selectedMatch.id]}
          onSave={handleSave}
          onClose={() => { setSelectedMatch(null); setSaveError(''); }}
          saving={saving}
        />
      )}

      {saveError && (
        <div className="fixed bottom-4 right-4 bg-red-900 border border-red-700 text-red-300 px-4 py-3 rounded-xl text-sm shadow-lg">
          {saveError}
        </div>
      )}
    </div>
  );
}
