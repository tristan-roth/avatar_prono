import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';

const MODE = { SIGNIN: 'signin', SIGNUP: 'signup', MAGIC: 'magic' };

export function LoginPage() {
  const { signInWithEmail, signUpWithEmail, signInWithMagicLink } = useAuth();
  const [mode,        setMode]        = useState(MODE.SIGNIN);
  const [email,       setEmail]       = useState('');
  const [password,    setPassword]    = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading,     setLoading]     = useState(false);
  const [error,       setError]       = useState('');
  const [magicSent,   setMagicSent]   = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === MODE.MAGIC) {
        await signInWithMagicLink(email);
        setMagicSent(true);
      } else if (mode === MODE.SIGNUP) {
        await signUpWithEmail(email, password, displayName);
        setError('');
        setMode(MODE.SIGNIN);
        setPassword('');
        alert('Compte créé ! Vérifiez votre email pour confirmer.');
      } else {
        await signInWithEmail(email, password);
      }
    } catch (err) {
      setError(err.message || 'Une erreur est survenue');
    } finally {
      setLoading(false);
    }
  }

  if (magicSent) {
    return (
      <div className="min-h-screen bg-navy-900 flex items-center justify-center p-4">
        <div className="bg-navy-800 rounded-2xl border border-navy-600 p-8 max-w-md w-full text-center">
          <p className="text-5xl mb-4">📬</p>
          <h2 className="text-xl font-bold text-white mb-2">Lien envoyé !</h2>
          <p className="text-gray-400 text-sm">
            Vérifiez votre boîte mail <strong className="text-white">{email}</strong> et cliquez sur le lien de connexion.
          </p>
          <button
            onClick={() => setMagicSent(false)}
            className="mt-6 text-gold-500 hover:underline text-sm"
          >
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-navy-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Hero */}
        <div className="text-center mb-8">
          <div className="text-6xl mb-3">🌍</div>
          <h1 className="text-3xl font-extrabold text-white">Avatar<span className="text-gold-500">Prono</span></h1>
          <p className="text-gray-400 mt-1">Coupe du Monde 2026 — Pronostics entre collègues</p>
        </div>

        <div className="bg-navy-800 rounded-2xl border border-navy-600 p-6 shadow-2xl">
          {/* Sélecteur de mode */}
          <div className="flex rounded-xl bg-navy-700 p-1 mb-6 gap-1">
            {[
              { key: MODE.SIGNIN, label: 'Connexion' },
              { key: MODE.SIGNUP, label: 'Inscription' },
              { key: MODE.MAGIC,  label: 'Magic Link' },
            ].map(({ key, label }) => (
              <button
                key={key}
                onClick={() => { setMode(key); setError(''); }}
                className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-colors ${
                  mode === key
                    ? 'bg-gold-500 text-navy-900'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === MODE.SIGNUP && (
              <div>
                <label className="block text-xs text-gray-400 mb-1">Prénom / Pseudo</label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  required
                  placeholder="Votre prénom ou pseudo"
                  className="w-full bg-navy-700 border border-navy-600 rounded-xl px-4 py-2.5 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-gold-500 transition-colors"
                />
              </div>
            )}

            <div>
              <label className="block text-xs text-gray-400 mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="vous@email.com"
                className="w-full bg-navy-700 border border-navy-600 rounded-xl px-4 py-2.5 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-gold-500 transition-colors"
              />
            </div>

            {mode !== MODE.MAGIC && (
              <div>
                <label className="block text-xs text-gray-400 mb-1">Mot de passe</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                  minLength={6}
                  className="w-full bg-navy-700 border border-navy-600 rounded-xl px-4 py-2.5 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-gold-500 transition-colors"
                />
              </div>
            )}

            {mode === MODE.MAGIC && (
              <p className="text-xs text-gray-400 bg-navy-700 rounded-xl px-4 py-3">
                Vous recevrez un lien de connexion par email. Pas de mot de passe à retenir.
              </p>
            )}

            {error && (
              <div className="bg-red-900/30 border border-red-700 rounded-xl px-4 py-2.5 text-red-400 text-sm">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-gold-500 hover:bg-gold-400 text-navy-900 font-bold rounded-xl transition-colors disabled:opacity-50 text-sm"
            >
              {loading
                ? 'Chargement…'
                : mode === MODE.SIGNUP
                ? "S'inscrire"
                : mode === MODE.MAGIC
                ? 'Recevoir le lien'
                : 'Se connecter'}
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-gray-600 mt-4">
          Réservé aux collègues • Avatar Prono 2026
        </p>
      </div>
    </div>
  );
}
