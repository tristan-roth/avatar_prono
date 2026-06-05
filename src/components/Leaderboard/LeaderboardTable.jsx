import { useAuth } from '../../contexts/AuthContext';

const MEDAL = { 1: '🥇', 2: '🥈', 3: '🥉' };

function StatBadge({ value, color }) {
  if (value == null || value === 0) return null;
  return (
    <span className={`inline-block px-1.5 py-0.5 rounded text-xs font-bold ${color}`}>
      {value}
    </span>
  );
}

export function LeaderboardTable({ rows }) {
  const { user } = useAuth();

  if (!rows.length) {
    return (
      <div className="text-center py-12 text-gray-500">
        <p className="text-4xl mb-3">🏆</p>
        <p>Le classement se remplira au fur et à mesure des matchs.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-navy-600">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-navy-700 text-gray-400 text-xs uppercase tracking-wide">
            <th className="text-left px-4 py-3 w-12">#</th>
            <th className="text-left px-4 py-3">Joueur</th>
            <th className="text-center px-4 py-3 w-20">Points</th>
            <th className="text-center px-3 py-3 w-16 hidden sm:table-cell">🎯 Exacts</th>
            <th className="text-center px-3 py-3 w-16 hidden sm:table-cell">✅ Résultats</th>
            <th className="text-center px-3 py-3 w-16 hidden md:table-cell">Pronos</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-navy-700">
          {rows.map((row) => {
            const isMe = user && row.id === user.id;
            return (
              <tr
                key={row.id}
                className={`transition-colors ${
                  isMe
                    ? 'bg-gold-500/10 border-l-2 border-l-gold-500'
                    : 'hover:bg-navy-700/50'
                }`}
              >
                {/* Rang */}
                <td className="px-4 py-3 text-center">
                  {MEDAL[row.rank] ? (
                    <span className="text-lg">{MEDAL[row.rank]}</span>
                  ) : (
                    <span className="text-gray-400 font-semibold">{row.rank}</span>
                  )}
                </td>

                {/* Joueur */}
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-full bg-navy-600 flex items-center justify-center text-sm font-bold text-gold-500 flex-shrink-0">
                      {(row.display_name || row.email || '?')[0].toUpperCase()}
                    </div>
                    <div>
                      <p className="font-semibold text-white">
                        {row.display_name || row.email?.split('@')[0]}
                        {isMe && <span className="ml-1 text-gold-400 text-xs">(moi)</span>}
                      </p>
                      <p className="text-xs text-gray-500 hidden sm:block">{row.email}</p>
                    </div>
                  </div>
                </td>

                {/* Points */}
                <td className="px-4 py-3 text-center">
                  <span className={`text-xl font-extrabold tabular-nums ${
                    row.rank === 1 ? 'text-gold-400' :
                    row.rank === 2 ? 'text-gray-300' :
                    row.rank === 3 ? 'text-amber-600' : 'text-white'
                  }`}>
                    {row.total_points}
                  </span>
                </td>

                {/* Scores exacts */}
                <td className="px-3 py-3 text-center hidden sm:table-cell">
                  <StatBadge value={row.exact_scores} color="bg-green-900/50 text-green-400" />
                </td>

                {/* Bons résultats */}
                <td className="px-3 py-3 text-center hidden sm:table-cell">
                  <StatBadge value={row.correct_results} color="bg-blue-900/50 text-blue-400" />
                </td>

                {/* Total pronos */}
                <td className="px-3 py-3 text-center hidden md:table-cell text-gray-400">
                  {row.predictions_scored}/{row.total_predictions}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
