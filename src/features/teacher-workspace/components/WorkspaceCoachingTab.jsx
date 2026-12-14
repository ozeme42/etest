import React, { lazy, Suspense, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Map as MapIcon, MessageSquarePlus, Plus } from 'lucide-react';
import { EmbeddedHubProvider } from '../../../components/v2/PageShell';
import { showToast } from '../../../components/ui/Toast';

const MyCoachingPage = lazy(() => import('../../../pages/MyCoachingPage'));

export default function WorkspaceCoachingTab({
  selectedStudent,
  currentUser,
  studentMeetings,
  addCoachingMeeting
}) {
  const navigate = useNavigate();
  const [meetingNote, setMeetingNote] = useState('');
  const [meetingNextGoal, setMeetingNextGoal] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!selectedStudent || !meetingNote.trim()) return;
    setIsSaving(true);
    try {
      await addCoachingMeeting({
        teacherId: currentUser?.id,
        studentId: selectedStudent.id,
        date: new Date().toISOString(),
        notes: meetingNote.trim(),
        nextGoal: meetingNextGoal.trim()
      });
      setMeetingNote('');
      setMeetingNextGoal('');
      showToast('Görüşme kaydı eklendi', 'success');
    } catch {
      showToast('Görüşme kaydedilemedi', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-[24px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 p-5 shadow-sm backdrop-blur-xl">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MessageSquarePlus size={17} className="text-indigo-500" />
            <h2 className="text-sm font-black text-[var(--color-text)]">
              Görüşme &amp; Mentorluk Kaydı Ekle ({studentMeetings.length} Kayıt)
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate(`/coaching/${selectedStudent.id}`)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-3 py-1.5 text-xs font-black text-white shadow-xs"
          >
            <MapIcon size={13} /> Haftalık Matris Editörünü Aç
          </button>
        </div>

        <form onSubmit={handleAdd} className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
          <input
            type="text"
            value={meetingNote}
            onChange={(e) => setMeetingNote(e.target.value)}
            placeholder="Görüşme özeti ve değerlendirme..."
            className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
          />
          <input
            type="text"
            value={meetingNextGoal}
            onChange={(e) => setMeetingNextGoal(e.target.value)}
            placeholder="Gelecek hafta hedefi (isteğe bağlı)..."
            className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
          />
          <button
            type="submit"
            disabled={isSaving || !meetingNote.trim()}
            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-black text-white shadow-xs hover:bg-emerald-500 disabled:opacity-50"
          >
            <Plus size={14} /> {isSaving ? 'Ekleniyor...' : 'Görüşme Kaydet'}
          </button>
        </form>

        {studentMeetings.length > 0 && (
          <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2">
            {studentMeetings.slice(0, 4).map((m) => (
              <div key={m.id} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)]/70 p-2.5 text-xs">
                <div className="font-black text-[var(--color-text)]">{m.notes}</div>
                {m.nextGoal && <div className="mt-0.5 font-semibold text-indigo-500">Hedef: {m.nextGoal}</div>}
                <div className="mt-1 text-[10px] font-semibold text-[var(--color-text-muted)]">
                  {new Date(m.date || m.createdAt).toLocaleDateString('tr-TR')}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <EmbeddedHubProvider>
        <Suspense
          fallback={
            <div className="flex min-h-[260px] items-center justify-center rounded-[24px] border border-[var(--color-border)] bg-[var(--color-surface)]/80 text-sm font-bold text-[var(--color-text-muted)]">
              Koçluk dosyası yükleniyor...
            </div>
          }
        >
          <MyCoachingPage studentId={selectedStudent.id} />
        </Suspense>
      </EmbeddedHubProvider>
    </div>
  );
}
