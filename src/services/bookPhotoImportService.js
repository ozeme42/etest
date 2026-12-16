import { getResolvedAiApiKey } from './aiSolutionService';
import { parseAnswerKeyString } from '../features/book-management/constants/bookHelpers';

const VISION_MODELS = [
  'gemini-3.6-flash',
  'gemini-3.5-flash',
  'gemini-2.5-flash',
  'gemini-3.1-flash-lite',
  'gemini-flash-latest'
];

export function compressPhotoFileToDataUrl(file, maxDimension = 1600, quality = 0.85) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Fotoğraf okunamadı.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Görsel yüklenemedi.'));
      img.onload = () => {
        const w = img.naturalWidth || img.width || 1200;
        const h = img.naturalHeight || img.height || 1200;
        const scale = Math.min(1, maxDimension / Math.max(w, h));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(w * scale));
        canvas.height = Math.max(1, Math.round(h * scale));
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        const base64 = dataUrl.split(';base64,')[1] || '';
        resolve({ name: file.name || 'foto.jpg', mimeType: 'image/jpeg', dataUrl, base64 });
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

function makeUid(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
}

export function parseRichBookStructureText(rawText = '', optionCount = 4, fallbackSubject = 'Genel') {
  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];

  const subjectMap = new Map();
  const ensureSubject = (name) => {
    const clean = String(name || fallbackSubject || 'Genel').trim();
    const key = clean.toLowerCase();
    if (!subjectMap.has(key)) {
      subjectMap.set(key, {
        id: makeUid('bs'),
        name: clean,
        topics: [],
        topicMap: new Map(),
        directTests: []
      });
    }
    return subjectMap.get(key);
  };

  const ensureTopic = (subjEntry, topicName) => {
    const clean = String(topicName || '').trim();
    if (!clean) return null;
    const key = clean.toLowerCase();
    if (!subjEntry.topicMap.has(key)) {
      const tp = { id: makeUid('tp'), name: clean, tests: [] };
      subjEntry.topicMap.set(key, tp);
      subjEntry.topics.push(tp);
    }
    return subjEntry.topicMap.get(key);
  };

  const cleanAns = (raw) =>
    String(raw || '')
      .replace(optionCount === 4 ? /[^A-Da-d]/g : /[^A-Ea-e]/g, '')
      .toUpperCase();

  lines.forEach((line) => {
    // Support pipe syntax: Subject | TestCount | QuestionsPerTest | OptionalAnswerKeys
    if (line.includes('|') && !line.includes('>')) {
      const parts = line.split('|').map((p) => p.trim());
      const subjName = parts[0] || fallbackSubject;
      const tCount = Math.max(1, Math.min(200, Number(parts[1]) || 10));
      const qCount = Math.max(1, Math.min(200, Number(parts[2]) || 12));
      const ansTokens = parts[3] ? parts[3].split(/[\s,;]+/).map(cleanAns).filter(Boolean) : [];
      const subj = ensureSubject(subjName);
      for (let i = 1; i <= tCount; i += 1) {
        const ansStr = ansTokens[i - 1] || '';
        subj.directTests.push({
          id: makeUid('t'),
          name: `Test ${i}`,
          questionCount: ansStr ? ansStr.length : qCount,
          answerKeyStr: ansStr
        });
      }
      return;
    }

    let left = line;
    let rawAns = '';
    const bracketMatch = left.match(/^(.+?)\s*\[([A-Ea-e\s]+)\]$/);
    if (bracketMatch) {
      left = bracketMatch[1].trim();
      rawAns = cleanAns(bracketMatch[2]);
    } else if (left.includes(':')) {
      const idx = left.lastIndexOf(':');
      const potentialAns = cleanAns(left.slice(idx + 1));
      if (potentialAns.length >= 3) {
        left = left.slice(0, idx).trim();
        rawAns = potentialAns;
      }
    }

    if (left.includes('>')) {
      const segs = left.split('>').map((s) => s.trim()).filter(Boolean);
      if (segs.length >= 3) {
        const subj = ensureSubject(segs[0]);
        const tp = ensureTopic(subj, segs[1]);
        const tName = segs.slice(2).join(' - ');
        tp.tests.push({
          id: makeUid('t'),
          name: tName,
          questionCount: rawAns ? rawAns.length : 12,
          answerKeyStr: rawAns
        });
        return;
      }
      if (segs.length === 2) {
        const subj = ensureSubject(segs[0]);
        const countMatch = segs[1].match(/^(.+?)\s*\((\d+)\s*(?:test)?\)$/i);
        if (countMatch) {
          const tp = ensureTopic(subj, countMatch[1]);
          const cnt = Math.max(1, Math.min(100, Number(countMatch[2]) || 1));
          for (let i = 1; i <= cnt; i += 1) {
            tp.tests.push({ id: makeUid('t'), name: `Test ${i}`, questionCount: 12, answerKeyStr: '' });
          }
        } else {
          subj.directTests.push({
            id: makeUid('t'),
            name: segs[1],
            questionCount: rawAns ? rawAns.length : 12,
            answerKeyStr: rawAns
          });
        }
        return;
      }
    }

    const topicCountMatch = left.match(/^(.+?)\s*\((\d+)\s*(?:test)?\)$/i);
    if (topicCountMatch) {
      const subj = ensureSubject(fallbackSubject);
      const tp = ensureTopic(subj, topicCountMatch[1]);
      const cnt = Math.max(1, Math.min(100, Number(topicCountMatch[2]) || 1));
      for (let i = 1; i <= cnt; i += 1) {
        tp.tests.push({ id: makeUid('t'), name: `Test ${i}`, questionCount: 12, answerKeyStr: '' });
      }
      return;
    }

    const subj = ensureSubject(fallbackSubject);
    subj.directTests.push({
      id: makeUid('t'),
      name: left,
      questionCount: rawAns ? rawAns.length : 12,
      answerKeyStr: rawAns
    });
  });

  return Array.from(subjectMap.values()).map(({ topicMap: _ignore, ...rest }) => rest);
}

export function buildBookPayloadFromTree({
  title,
  publisher,
  optionCount = 4,
  treeSubjects = []
}) {
  const opt = Number(optionCount) || 4;
  return {
    title: String(title || '').trim() || 'Yeni Soru Bankası',
    publisher: String(publisher || '').trim() || 'Kendi Kaynağım',
    optionCount: opt,
    subjects: treeSubjects.map((subj) => {
      const normalizedTopics = (subj.topics || [])
        .filter((tp) => tp.name && tp.name.trim())
        .map((tp) => ({
          id: tp.id || makeUid('tp'),
          name: tp.name.trim(),
          tests: (tp.tests || []).map((t, idx) => {
            const qCount = Math.max(1, Number(t.questionCount) || 12);
            const ansKey = t.answerKeyStr
              ? parseAnswerKeyString(t.answerKeyStr, qCount, opt, 1)
              : undefined;
            return {
              id: t.id || makeUid('t'),
              name: String(t.name || `Test ${idx + 1}`).trim(),
              questionCount: qCount,
              ...(ansKey && Object.keys(ansKey).length > 0 ? { answerKey: ansKey } : {})
            };
          })
        }));

      const normalizedDirectTests = (subj.directTests || []).map((t, idx) => {
        const qCount = Math.max(1, Number(t.questionCount) || 12);
        const ansKey = t.answerKeyStr
          ? parseAnswerKeyString(t.answerKeyStr, qCount, opt, 1)
          : undefined;
        return {
          id: t.id || makeUid('t'),
          name: String(t.name || `Test ${idx + 1}`).trim(),
          questionCount: qCount,
          ...(ansKey && Object.keys(ansKey).length > 0 ? { answerKey: ansKey } : {})
        };
      });

      return {
        id: subj.id || makeUid('bs'),
        name: String(subj.name || 'Genel').trim(),
        topics: normalizedTopics,
        directTests: normalizedDirectTests
      };
    })
  };
}

export async function analyzeBookPhotosWithAi({
  tocImages = [],
  answerImages = [],
  userId,
  defaultOptionCount = 4
}) {
  if (tocImages.length === 0 && answerImages.length === 0) {
    throw new Error('Lütfen en az bir İçindekiler veya Cevap Anahtarı fotoğrafı seçin.');
  }

  const apiKey = await getResolvedAiApiKey(userId);
  if (!apiKey) {
    throw new Error(
      'Fotoğraf analizi için Gemini API anahtarı tanımlı değil. İsterseniz metinden toplu konu/test yapıştırarak devam edebilirsiniz.'
    );
  }

  const parts = [];
  tocImages.forEach((img, idx) => {
    if (!img?.base64) return;
    parts.push({ text: `İÇİNDEKİLER SAYFASI FOTOĞRAFI #${idx + 1}:` });
    parts.push({ inlineData: { mimeType: img.mimeType || 'image/jpeg', data: img.base64 } });
  });
  answerImages.forEach((img, idx) => {
    if (!img?.base64) return;
    parts.push({ text: `CEVAP ANAHTARI / ÇÖZÜM SAYFASI FOTOĞRAFI #${idx + 1}:` });
    parts.push({ inlineData: { mimeType: img.mimeType || 'image/jpeg', data: img.base64 } });
  });

  const prompt = `Sen bir Türk okul kitapları ve test kitapları ayrıştırma uzmanısın.
Yukarıdaki fotoğrafları dikkatlice incele (İçindekiler sayfası konu ve test başlıklarını, Cevap Anahtarı / Çözüm sayfaları ise test numaralarını ve şık harflerini içerir).

GÖREVİN:
1. Kitap kapağında/başlığında görünüyorsa "bookTitle" ve "publisher" bilgisini çıkar (yoksa boş bırak).
2. Kitaptaki dersleri ("subjects"), her ders altındaki ünite/konuları ("topics") ve her konudaki testleri ("tests") sırasıyla listele. Eğer konu ayrımı yoksa tüm testleri "Genel Testler" adlı tek konu altında topla.
3. Cevap anahtarı fotoğrafı yüklendiyse her testin karşısına doğru cevap harflerini bitişik büyük harf dizisi olarak "answerKeyStr" alanına yaz (örnek: "ABCDABDCABCD"). Şık sayısı ${defaultOptionCount} olabilir (A-D veya A-E). Okuyamadığın anahtarları uydurma, boş "" bırak.
4. Soru sayısını ("questionCount") cevap anahtarı uzunluğundan veya sayfadan tespit et, emin değilsen 12 yaz.

SADECE geçerli JSON döndür:
{
  "bookTitle": "string",
  "publisher": "string",
  "subjects": [
    {
      "name": "Ders Adı",
      "topics": [
        {
          "name": "Konu / Ünite Adı",
          "tests": [
            { "name": "Test 1", "questionCount": 12, "answerKeyStr": "ABCDABCDABCD" }
          ]
        }
      ]
    }
  ]
}`;

  parts.push({ text: prompt });

  const body = {
    contents: [{ parts }],
    generationConfig: {
      temperature: 0.1,
      maxOutputTokens: 4096,
      responseMimeType: 'application/json'
    }
  };

  let parsed = null;
  let lastError = null;
  for (const model of VISION_MODELS) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error?.message || `HTTP ${res.status}`);
      }
      const data = await res.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
      parsed = JSON.parse(cleaned);
      if (parsed && Array.isArray(parsed.subjects)) break;
    } catch (err) {
      lastError = err;
    }
  }

  if (!parsed || !Array.isArray(parsed.subjects)) {
    throw new Error(lastError?.message || 'Fotoğraflar analiz edilemedi.');
  }

  const subjects = parsed.subjects.map((s) => ({
    id: makeUid('bs'),
    name: String(s.name || 'Genel').trim(),
    topics: (s.topics || []).map((tp) => ({
      id: makeUid('tp'),
      name: String(tp.name || 'Genel Konu').trim(),
      tests: (tp.tests || []).map((t, idx) => {
        const ansStr = String(t.answerKeyStr || '')
          .replace(defaultOptionCount === 4 ? /[^A-Da-d]/g : /[^A-Ea-e]/g, '')
          .toUpperCase();
        const qCount = ansStr.length > 0 ? ansStr.length : Math.max(1, Number(t.questionCount) || 12);
        return {
          id: makeUid('t'),
          name: String(t.name || `Test ${idx + 1}`).trim(),
          questionCount: qCount,
          answerKeyStr: ansStr
        };
      })
    })),
    directTests: []
  }));

  return {
    bookTitle: String(parsed.bookTitle || '').trim(),
    publisher: String(parsed.publisher || '').trim(),
    subjects
  };
}