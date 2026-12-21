-- E-TEST PLATFORM - STUDY SESSIONS MIGRATION
-- Supabase SQL Editor'de tek başına çalıştırılabilir.
-- Çalışma Odası oturumlarının kalıcı ve cihazlar arası takibi için gerekli tablo.

CREATE TABLE IF NOT EXISTS public.study_sessions (
    id VARCHAR(100) PRIMARY KEY,
    student_id VARCHAR(100) NOT NULL,
    session_date TIMESTAMPTZ DEFAULT NOW(),
    duration_seconds INTEGER DEFAULT 0,
    duration_minutes INTEGER DEFAULT 0,
    subject VARCHAR(120) DEFAULT 'Genel',
    topic VARCHAR(255) DEFAULT '',
    title VARCHAR(255) DEFAULT '',
    source VARCHAR(50) DEFAULT 'pomodoro',
    questions_solved INTEGER DEFAULT 0,
    completed BOOLEAN DEFAULT TRUE,
    raw_data JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.study_sessions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public study_sessions" ON public.study_sessions;
CREATE POLICY "Allow public study_sessions" ON public.study_sessions
  FOR ALL USING (true) WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_study_sessions_student_date
  ON public.study_sessions (student_id, session_date DESC);
