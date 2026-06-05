import { format, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';

const STATUS_LABELS = {
  NS:   { label: 'À venir',    color: 'text-gray-400' },
  '1H': { label: '1ère MT',   color: 'text-green-400 animate-pulse' },
  HT:   { label: 'Mi-temps',  color: 'text-yellow-400' },
  '2H': { label: '2ème MT',   color: 'text-green-400 animate-pulse' },
  ET:   { label: 'Prolong.',  color: 'text-orange-400 animate-pulse' },
  BT:   { label: 'Pause ET',  color: 'text-orange-400' },
  P:    { label: 'Tirs au but', color: 'text-red-400 animate-pulse' },
  FT:   { label: 'Terminé',   color: 'text-gray-500' },
  AET:  { label: 'Ap. prolong.', color: 'text-gray-500' },
  PEN:  { label: 'Ap. TAB',   color: 'text-gray-500' },
  PST:  { label: 'Reporté',   color: 'text-red-400' },
  CANC: { label: 'Annulé',    color: 'text-red-500' },
};

function TeamLogo({ src, alt }) {
  return (
    <img
      src={src}
      alt={alt}
      className="h-10 w-10 object-contain"
      onError={(e) => { e.currentTarget.style.display = 'none'; }}
    />
  );
}

export function MatchCard({ match, prediction, onPredictClick }) {
  const statusInfo = STATUS_LABELS[match.status] || { label: match.status, color: 'text-gray-400' };
  const isLive     = ['1H', 'HT', '2H', 'ET', 'BT', 'P'].includes(match.status);
  const isFinished = ['FT', 'AET', 'PEN'].includes(match.status);
  const isUpcoming = match.status === 'NS';

  let matchDate = null;
  try { matchDate = parseISO(match.date); } catch (_) {}

  return (
    <div
      className={`relative bg-navy-700 rounded-xl border transition-all duration-200 ${
        isLive
          ? 'border-green-500/50 shadow-green-900/20 shadow-lg'
          : 'border-navy-600 hover:border-navy-500'
      }`}
    >
      {/* Badge LIVE */}
      {isLive && (
        <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-green-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
          LIVE
        </span>
      )}

      <div className="p-4">
        {/* Date + statut */}
        <div className="flex justify-between items-center text-xs mb-3">
          <span className="text-gray-400">
            {matchDate
              ? format(matchDate, "d MMM · HH'h'mm", { locale: fr })
              : '—'}
          </span>
          <span className={`font-semibold ${statusInfo.color}`}>{statusInfo.label}</span>
        </div>

        {/* Equipes + score */}
        <div className="flex items-center justify-between gap-2">
          {/* Domicile */}
          <div className="flex flex-col items-center gap-1.5 w-24 text-center">
            <TeamLogo src={match.homeLogo} alt={match.homeTeam} />
            <span className="text-xs text-white font-medium leading-tight">{match.homeTeam}</span>
          </div>

          {/* Score central */}
          <div className="flex flex-col items-center gap-1">
            {isFinished || isLive ? (
              <div className="flex items-center gap-2">
                <span className="text-3xl font-extrabold text-white tabular-nums">
                  {match.homeScore ?? '—'}
                </span>
                <span className="text-gray-500 text-xl">:</span>
                <span className="text-3xl font-extrabold text-white tabular-nums">
                  {match.awayScore ?? '—'}
                </span>
              </div>
            ) : (
              <span className="text-xl font-bold text-gray-500">VS</span>
            )}

            {/* Mon pronostic */}
            {prediction ? (
              <span className="text-xs text-gold-400 font-medium">
                Mon prono : {prediction.home_score}–{prediction.away_score}
                {prediction.points_earned !== null && (
                  <span className={`ml-1 font-bold ${
                    prediction.points_earned === 3 ? 'text-green-400' :
                    prediction.points_earned === 1 ? 'text-blue-400' : 'text-red-400'
                  }`}>
                    ({prediction.points_earned > 0 ? '+' : ''}{prediction.points_earned}pt)
                  </span>
                )}
              </span>
            ) : isUpcoming ? (
              <span className="text-xs text-gray-500 italic">Pas de prono</span>
            ) : null}
          </div>

          {/* Extérieur */}
          <div className="flex flex-col items-center gap-1.5 w-24 text-center">
            <TeamLogo src={match.awayLogo} alt={match.awayTeam} />
            <span className="text-xs text-white font-medium leading-tight">{match.awayTeam}</span>
          </div>
        </div>

        {/* Bouton pronostic */}
        {isUpcoming && onPredictClick && (
          <button
            onClick={() => onPredictClick(match)}
            className={`mt-3 w-full py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              prediction
                ? 'bg-navy-600 text-gold-400 hover:bg-navy-500'
                : 'bg-gold-500 text-navy-900 hover:bg-gold-400'
            }`}
          >
            {prediction ? '✏️ Modifier le prono' : '+ Pronostiquer'}
          </button>
        )}

        {/* Lieu */}
        {match.city && (
          <p className="mt-2 text-center text-xs text-gray-600 truncate">
            📍 {match.venue ? `${match.venue}, ` : ''}{match.city}
          </p>
        )}
      </div>
    </div>
  );
}
