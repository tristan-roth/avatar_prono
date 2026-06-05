/**
 * GET /.netlify/functions/get-matches
 *
 * Proxy + cache côté serveur pour l'API Football.
 * Le front-end n'appelle JAMAIS l'API externe directement.
 * Cache stocké dans Supabase (table matches_cache) — TTL 30 min.
 */

const { createClient } = require('@supabase/supabase-js');

const CACHE_KEY     = 'wc2026_fixtures';
const CACHE_TTL_MIN = 30;

const RAPIDAPI_HOST = 'api-football-v1.p.rapidapi.com';
const LEAGUE_ID     = process.env.API_FOOTBALL_LEAGUE_ID || '1';
const SEASON        = process.env.API_FOOTBALL_SEASON    || '2026';

const cors = {
  'Access-Control-Allow-Origin':  '*',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Content-Type': 'application/json',
};

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: cors, body: '' };
  }

  if (event.httpMethod !== 'GET') {
    return { statusCode: 405, headers: cors, body: JSON.stringify({ error: 'Method not allowed' }) };
  }

  // Supabase avec la service role key — écriture autorisée même avec RLS
  const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );

  try {
    // 1. Vérifier le cache
    const { data: cached, error: cacheErr } = await supabase
      .from('matches_cache')
      .select('data, expires_at')
      .eq('cache_key', CACHE_KEY)
      .single();

    if (!cacheErr && cached && new Date(cached.expires_at) > new Date()) {
      console.log('[get-matches] cache hit');
      return {
        statusCode: 200,
        headers: cors,
        body: JSON.stringify({ source: 'cache', matches: cached.data }),
      };
    }

    // 2. Appel API Football
    console.log('[get-matches] cache miss — fetching from API Football');
    const apiUrl = `https://${RAPIDAPI_HOST}/v3/fixtures?league=${LEAGUE_ID}&season=${SEASON}`;

    const apiRes = await fetch(apiUrl, {
      headers: {
        'X-RapidAPI-Key':  process.env.RAPIDAPI_KEY,
        'X-RapidAPI-Host': RAPIDAPI_HOST,
      },
    });

    if (!apiRes.ok) {
      const errText = await apiRes.text();
      console.error('[get-matches] API error:', apiRes.status, errText);
      // Si le cache est expiré mais qu'on a toujours des données, on les retourne
      if (cached) {
        return {
          statusCode: 200,
          headers: cors,
          body: JSON.stringify({ source: 'stale_cache', matches: cached.data }),
        };
      }
      return {
        statusCode: 502,
        headers: cors,
        body: JSON.stringify({ error: `API Football error: ${apiRes.status}` }),
      };
    }

    const json    = await apiRes.json();
    const matches = json.response || [];

    // 3. Mettre à jour le cache dans Supabase
    const expiresAt = new Date(Date.now() + CACHE_TTL_MIN * 60 * 1000).toISOString();
    await supabase.from('matches_cache').upsert(
      { cache_key: CACHE_KEY, data: matches, expires_at: expiresAt },
      { onConflict: 'cache_key' }
    );

    return {
      statusCode: 200,
      headers: cors,
      body: JSON.stringify({ source: 'api', matches }),
    };
  } catch (err) {
    console.error('[get-matches] unexpected error:', err);
    return {
      statusCode: 500,
      headers: cors,
      body: JSON.stringify({ error: 'Internal server error' }),
    };
  }
};
