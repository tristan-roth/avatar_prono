/**
 * Netlify Scheduled Function — s'exécute toutes les 15 min (voir netlify.toml)
 * Peut aussi être appelée manuellement via POST /.netlify/functions/score-predictions
 *
 * Logique de scoring :
 *   3 pts — score exact (home ET away corrects)
 *   1 pt  — bon résultat (victoire domicile / nul / victoire extérieur)
 *   0 pt  — mauvais résultat
 */

const { createClient } = require('@supabase/supabase-js');

const CACHE_KEY = 'wc2026_fixtures';

const cors = {
  'Access-Control-Allow-Origin':  '*',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Content-Type': 'application/json',
};

function getResult(home, away) {
  if (home > away) return 'home';
  if (away > home) return 'away';
  return 'draw';
}

function calcPoints(pred, actual) {
  if (pred.home === actual.home && pred.away === actual.away) return 3;
  if (getResult(pred.home, pred.away) === getResult(actual.home, actual.away)) return 1;
  return 0;
}

exports.handler = async (event) => {
  // Autoriser POST manuel (ex: bouton admin) et appel schedulé
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: cors, body: '' };
  }

  const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );

  try {
    // 1. Lire le cache de matchs
    const { data: cached, error: cacheErr } = await supabase
      .from('matches_cache')
      .select('data')
      .eq('cache_key', CACHE_KEY)
      .single();

    if (cacheErr || !cached) {
      return {
        statusCode: 200,
        headers: cors,
        body: JSON.stringify({ message: 'No match cache found — skipping scoring.' }),
      };
    }

    // Ne retenir que les matchs terminés (Short = FT, AET, PEN)
    const finishedMatches = (cached.data || []).filter(
      (m) => ['FT', 'AET', 'PEN'].includes(m.fixture?.status?.short)
    );

    if (finishedMatches.length === 0) {
      return {
        statusCode: 200,
        headers: cors,
        body: JSON.stringify({ message: 'No finished matches yet.' }),
      };
    }

    const finishedIds = finishedMatches.map((m) => String(m.fixture.id));

    // 2. Charger les pronostics non encore scorés pour ces matchs
    const { data: predsToScore, error: predsErr } = await supabase
      .from('predictions')
      .select('id, user_id, match_id, home_score, away_score')
      .in('match_id', finishedIds)
      .is('points_earned', null);

    if (predsErr) throw predsErr;
    if (!predsToScore || predsToScore.length === 0) {
      return {
        statusCode: 200,
        headers: cors,
        body: JSON.stringify({ message: 'All predictions already scored.' }),
      };
    }

    // 3. Construire un index matchId → résultat réel
    const resultIndex = {};
    for (const m of finishedMatches) {
      resultIndex[String(m.fixture.id)] = {
        home: m.goals.home,
        away: m.goals.away,
      };
    }

    // 4. Calculer et mettre à jour les points
    let updated = 0;
    for (const pred of predsToScore) {
      const actual = resultIndex[pred.match_id];
      if (!actual || actual.home === null || actual.away === null) continue;

      const pts = calcPoints(
        { home: pred.home_score, away: pred.away_score },
        actual
      );

      const { error: updateErr } = await supabase
        .from('predictions')
        .update({ points_earned: pts, updated_at: new Date().toISOString() })
        .eq('id', pred.id);

      if (!updateErr) updated++;
    }

    console.log(`[score-predictions] Updated ${updated} predictions.`);
    return {
      statusCode: 200,
      headers: cors,
      body: JSON.stringify({ message: `Scored ${updated} predictions.` }),
    };
  } catch (err) {
    console.error('[score-predictions] error:', err);
    return {
      statusCode: 500,
      headers: cors,
      body: JSON.stringify({ error: 'Scoring failed', detail: err.message }),
    };
  }
};
