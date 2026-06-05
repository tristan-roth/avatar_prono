import { useLeaderboard } from '../hooks/useLeaderboard';
import { LeaderboardTable } from '../components/Leaderboard/LeaderboardTable';
import { LoadingSpinner } from '../components/UI/LoadingSpinner';
import { useAuth } from '../contexts/AuthContext';

export function LeaderboardPage() {
  const { rows, loading, error, refetch } = useLeaderboard();
  const { user, profile } = useAuth();

  const myRow = rows.find((r) => r.id === user?.id);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <LoadingSpinner size="lg" />
        <p className="text-gray-400">Chargement du classement…</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-extrabold text-white">
          🏆 <span className="text-gold-500">Classement</span>
        </h1>
        <button
          onClick={refetch}
          className="px-4 py-2 text-xs border border-navy-600 text-gray-400 hover:text-white hover:border-gray-500 rounded-lg transition-colors"
        >
          ↻ Actualiser
        </button>
      </div>

      {/* Ma position (si pas dans le top visible) */}
      {myRow && (
        <div className="mb-4 p-4 bg-navy-800 border border-gold-500/30 rounded-xl flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-gold-500/20 flex items-center justify-center text-lg font-bold text-gold-400">
              {myRow.rank}
            </div>
            <div>
              <p className="font-semibold text-white text-sm">
                {profile?.display_name || profile?.email?.split('@')[0]}
              </p>
              <p className="text-xs text-gray-500">Ma position</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-2xl font-extrabold text-gold-400">{myRow.total_points}</p>
            <p className="text-xs text-gray-500">points</p>
          </div>
        </div>
      )}

      {/* Barème */}
      <div className="mb-4 flex gap-3 text-xs">
        <span className="px-2 py-1 bg-green-900/40 text-green-400 rounded-lg">🎯 Score exact = 3 pts</span>
        <span className="px-2 py-1 bg-blue-900/40 text-blue-400 rounded-lg">✅ Bon résultat = 1 pt</span>
        <span className="px-2 py-1 bg-red-900/40 text-red-400 rounded-lg">❌ Raté = 0 pt</span>
      </div>

      {error ? (
        <div className="text-center py-12">
          <p className="text-red-400 text-sm">{error}</p>
        </div>
      ) : (
        <LeaderboardTable rows={rows} />
      )}
    </div>
  );
}
