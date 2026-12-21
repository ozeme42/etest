-- E-TEST PLATFORM - STUDY SESSIONS MIGRATION
-- Supabase SQL Editor'de tek başına çalıştırılabilir.
-- Daha önce farklı şemayla oluşturulmuş bir study_sessions tablosu varsa
-- eksik alanları ekler; yoksa tabloyu baştan oluşturur.

CREATE TABLE IF NOT EXISTS public.study_sessions (
    id VARCHAR(100) PRIMARY KEY,
    student_id VARCHAR(100) NOT NULL,
    room_id VARCHAR(100),
    task_id VARCHAR(100),
    subject VARCHAR(120) DEFAULT 'Genel',
    duration_seconds INTEGER DEFAULT 0,
    completed_questions INTEGER DEFAULT 0,
    mode VARCHAR(50) DEFAULT 'pomodoro',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    session_date TIMESTAMPTZ DEFAULT NOW(),
    duration_minutes INTEGER DEFAULT 0,
    topic VARCHAR(255) DEFAULT '',
    title VARCHAR(255) DEFAULT '',
    source VARCHAR(50) DEFAULT 'pomodoro',
    questions_solved INTEGER DEFAULT 0,
    completed BOOLEAN DEFAULT TRUE,
    raw_data JSONB DEFAULT '{}'::jsonb
);

-- Mevcut eski şemadaki sütunlar (yoksa eklenir)
ALTER TABLE public.study_sessions ADD COLUMN IF NOT EXISTS room_id VARCHAR(100);
ALTER TABLE public.study_sessions ADD COLUMN IF NOT EXISTS task_id VARCHAR(100);
ALTER TABLE public.study_sessions ADD COLUMN IF NOT EXISTS subject VARCHAR(120) DEFAULT 'Genel';
ALTER TABLE public.study_sessions ADD COLUMN IF NOT EXISTS duration_seconds INTEGER DEFAULT 0;
ALTER TABLE public.study_sessions ADD COLUMN IF NOT EXISTS completed_questions INTEGER DEFAULT 0;
ALTER TABLE public.study_sessions ADD COLUMN IF NOT EXISTS mode VARCHAR(50) DEFAULT 'pomodoro';
ALTER TABLE public.study_sessions ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();

-- Yeni şema sütunları (yoksa eklenir)
ALTER TABLE public.study_sessions ADD COLUMN IF NOT EXISTS session_date TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE public.study_sessions ADD COLUMN IF NOT EXISTS duration_minutes INTEGER DEFAULT 0;
ALTER TABLE public.study_sessions ADD COLUMN IF NOT EXISTS topic VARCHAR(255) DEFAULT '';
ALTER TABLE public.study_sessions ADD COLUMN IF NOT EXISTS title VARCHAR(255) DEFAULT '';
ALTER TABLE public.study_sessions ADD COLUMN IF NOT EXISTS source VARCHAR(50) DEFAULT 'pomodoro';
ALTER TABLE public.study_sessions ADD COLUMN IF NOT EXISTS questions_solved INTEGER DEFAULT 0;
ALTER TABLE public.study_sessions ADD COLUMN IF NOT EXISTS completed BOOLEAN DEFAULT TRUE;
ALTER TABLE public.study_sessions ADD COLUMN IF NOT EXISTS raw_data JSONB DEFAULT '{}'::jsonb;

-- Eski kayıtları yeni alanlarla uyumlu hale getir
UPDATE public.study_sessions
SET session_date = COALESCE(session_date, created_at),
    duration_minutes = CASE
      WHEN COALESCE(duration_minutes, 0) = 0
        THEN GREATEST(1, ROUND(COALESCE(duration_seconds, 0) / 60.0))::INTEGER
      ELSE duration_minutes
    END,
    source = COALESCE(NULLIF(source, ''), NULLIF(mode, ''), 'pomodoro'),
    questions_solved = CASE
      WHEN COALESCE(questions_solved, 0) = 0 THEN COALESCE(completed_questions, 0)
      ELSE questions_solved
    END
WHERE session_date IS NULL
   OR COALESCE(duration_minutes, 0) = 0
   OR source IS NULL
   OR source = ''
   OR questions_solved IS NULL;

ALTER TABLE public.study_sessions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public study_sessions" ON public.study_sessions;
CREATE POLICY "Allow public study_sessions" ON public.study_sessions
  FOR ALL USING (true) WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_study_sessions_student_date
  ON public.study_sessions (student_id, session_date DESC);
