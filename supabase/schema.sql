-- ============================================================
-- Avatar Prono — Coupe du Monde 2026
-- Script SQL à exécuter dans : Supabase > SQL Editor
-- ============================================================

-- Extension UUID (activée par défaut sur Supabase)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- TABLE : profiles
-- Créée automatiquement à l'inscription via trigger
-- ============================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id             UUID        REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email          TEXT        NOT NULL,
  display_name   TEXT,
  avatar_url     TEXT,
  total_points   INTEGER     NOT NULL DEFAULT 0,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- TABLE : matches_cache
-- Cache côté serveur rempli par la Netlify Function get-matches
-- ============================================================
CREATE TABLE IF NOT EXISTS public.matches_cache (
  id          SERIAL      PRIMARY KEY,
  cache_key   TEXT        UNIQUE NOT NULL,
  data        JSONB       NOT NULL,
  expires_at  TIMESTAMPTZ NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- TABLE : predictions
-- Un pronostic par utilisateur par match
-- ============================================================
CREATE TABLE IF NOT EXISTS public.predictions (
  id             UUID        DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id        UUID        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  match_id       TEXT        NOT NULL,   -- ID du match dans l'API externe
  home_score     INTEGER     NOT NULL CHECK (home_score >= 0),
  away_score     INTEGER     NOT NULL CHECK (away_score >= 0),
  points_earned  INTEGER     DEFAULT NULL, -- NULL = résultat pas encore connu
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, match_id)
);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE public.profiles     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matches_cache ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.predictions  ENABLE ROW LEVEL SECURITY;

-- Profiles : lecture publique, écriture sur son propre profil
CREATE POLICY "profiles_select_all"
  ON public.profiles FOR SELECT USING (true);

CREATE POLICY "profiles_insert_own"
  ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Matches cache : lecture publique (écriture via service role dans la Function)
CREATE POLICY "cache_select_all"
  ON public.matches_cache FOR SELECT USING (true);

-- Predictions : lecture publique, CRUD sur ses propres pronostics
CREATE POLICY "predictions_select_all"
  ON public.predictions FOR SELECT USING (true);

CREATE POLICY "predictions_insert_own"
  ON public.predictions FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "predictions_update_own"
  ON public.predictions FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "predictions_delete_own"
  ON public.predictions FOR DELETE USING (auth.uid() = user_id);

-- ============================================================
-- TRIGGER : création automatique du profil à l'inscription
-- ============================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, display_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(
      NEW.raw_user_meta_data->>'display_name',
      split_part(NEW.email, '@', 1)
    )
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- TRIGGER : recalcul du total de points quand un pronostic est scoré
-- ============================================================
CREATE OR REPLACE FUNCTION public.update_user_total_points()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  UPDATE public.profiles
  SET
    total_points = (
      SELECT COALESCE(SUM(points_earned), 0)
      FROM public.predictions
      WHERE user_id = NEW.user_id
        AND points_earned IS NOT NULL
    ),
    updated_at = NOW()
  WHERE id = NEW.user_id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_prediction_scored ON public.predictions;
CREATE TRIGGER on_prediction_scored
  AFTER UPDATE OF points_earned ON public.predictions
  FOR EACH ROW
  WHEN (OLD.points_earned IS DISTINCT FROM NEW.points_earned)
  EXECUTE FUNCTION public.update_user_total_points();

-- ============================================================
-- VUE : classement général
-- ============================================================
CREATE OR REPLACE VIEW public.leaderboard AS
SELECT
  p.id,
  p.display_name,
  p.email,
  p.avatar_url,
  p.total_points,
  COUNT(pr.id) FILTER (WHERE pr.points_earned = 3)  AS exact_scores,
  COUNT(pr.id) FILTER (WHERE pr.points_earned = 1)  AS correct_results,
  COUNT(pr.id) FILTER (WHERE pr.points_earned = 0)  AS wrong_results,
  COUNT(pr.id) FILTER (WHERE pr.points_earned IS NOT NULL) AS predictions_scored,
  COUNT(pr.id) AS total_predictions,
  ROW_NUMBER() OVER (
    ORDER BY p.total_points DESC,
             COUNT(pr.id) FILTER (WHERE pr.points_earned = 3) DESC,
             COUNT(pr.id) FILTER (WHERE pr.points_earned = 1) DESC
  ) AS rank
FROM public.profiles p
LEFT JOIN public.predictions pr ON p.id = pr.user_id
GROUP BY p.id, p.display_name, p.email, p.avatar_url, p.total_points
ORDER BY p.total_points DESC;
