import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

export function usePredictions() {
  const { user } = useAuth();
  const [predictions, setPredictions] = useState({});  // { matchId: predictionRow }
  const [loading,     setLoading]     = useState(true);
  const [saving,      setSaving]      = useState(false);

  const fetchPredictions = useCallback(async () => {
    if (!user) { setPredictions({}); setLoading(false); return; }
    setLoading(true);
    const { data } = await supabase
      .from('predictions')
      .select('*')
      .eq('user_id', user.id);

    const map = {};
    (data || []).forEach((p) => { map[p.match_id] = p; });
    setPredictions(map);
    setLoading(false);
  }, [user]);

  useEffect(() => { fetchPredictions(); }, [fetchPredictions]);

  async function savePrediction(matchId, homeScore, awayScore) {
    if (!user) throw new Error('Non connecté');
    setSaving(true);
    try {
      const payload = {
        user_id:    user.id,
        match_id:   matchId,
        home_score: homeScore,
        away_score: awayScore,
        updated_at: new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from('predictions')
        .upsert(payload, { onConflict: 'user_id,match_id' })
        .select()
        .single();

      if (error) throw error;

      setPredictions((prev) => ({ ...prev, [matchId]: data }));
      return data;
    } finally {
      setSaving(false);
    }
  }

  async function deletePrediction(matchId) {
    if (!user) return;
    await supabase
      .from('predictions')
      .delete()
      .eq('user_id', user.id)
      .eq('match_id', matchId);
    setPredictions((prev) => {
      const next = { ...prev };
      delete next[matchId];
      return next;
    });
  }

  return { predictions, loading, saving, savePrediction, deletePrediction, refetch: fetchPredictions };
}
