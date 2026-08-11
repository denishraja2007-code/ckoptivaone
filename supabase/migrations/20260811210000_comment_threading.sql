-- Add reply threading + reaction columns to comments
-- parent_id allows 1-level reply threading (YouTube-style)
ALTER TABLE public.comments
  ADD COLUMN IF NOT EXISTS parent_id uuid REFERENCES public.comments(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS likes integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS dislikes integer NOT NULL DEFAULT 0;

-- Index for fast child-comment lookups
CREATE INDEX IF NOT EXISTS idx_comments_parent_id ON public.comments(parent_id);

-- Per-user reaction tracking table (prevents duplicate votes)
CREATE TABLE IF NOT EXISTS public.comment_reactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  comment_id uuid NOT NULL REFERENCES public.comments(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reaction text NOT NULL CHECK (reaction IN ('like', 'dislike')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (comment_id, user_id)
);

-- RLS for comment_reactions
ALTER TABLE public.comment_reactions ENABLE ROW LEVEL SECURITY;

-- Anyone authenticated can read reactions
CREATE POLICY "Authenticated users can read reactions"
  ON public.comment_reactions FOR SELECT
  TO authenticated
  USING (true);

-- Users can insert their own reaction
CREATE POLICY "Users can insert own reaction"
  ON public.comment_reactions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Users can update their own reaction
CREATE POLICY "Users can update own reaction"
  ON public.comment_reactions FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

-- Users can delete their own reaction
CREATE POLICY "Users can delete own reaction"
  ON public.comment_reactions FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Enable realtime for comment_reactions
ALTER PUBLICATION supabase_realtime ADD TABLE public.comment_reactions;
