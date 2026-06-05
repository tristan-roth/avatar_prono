import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

export function useLeaderboard() {
  const [rows,    setRows]    = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);

  async function fetchLeaderboard() {
    setLoading(true);
    setError(null);
    const { data, error: err } = await supabase
      .from('leaderboard')
      .select('*')
      .order('rank', { ascending: true });

    if (err) setError(err.message);
    else setRows(data || []);
    setLoading(false);
  }

  useEffect(() => {
    fetchLeaderboard();

    // Mise à jour en temps réel quand un profil change (points)
    const channel = supabase
      .channel('leaderboard-changes')
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'profiles' }, () => {
        fetchLeaderboard();
      })
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, []);

  return { rows, loading, error, refetch: fetchLeaderboard };
}
