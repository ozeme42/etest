import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { createContext, useContext, useState, useEffect, useMemo } from 'react';
import {
  dbGetTrackedBooks,
  dbAddTrackedBook,
  dbUpdateTrackedBook,
  dbDeleteTrackedBook,
  dbAddTrackedBookTest,
  dbBatchUpsertTrackedBookTests,
  dbDeleteTrackedBookTest,
  dbDeleteTrackedBookTestsBatch,
  toUUID
} from '../services/supabaseService';
import { safeSetItem } from '../utils/storageUtils';
import { isCacheValid, touchCache, invalidateCache } from '../utils/cacheManager';

const TrackedBookContext = createContext();
let _inflightBooksSync = null;

export function useTrackedBooks() {
  return useContext(TrackedBookContext);
}

export const getDeletedBookIds = () => {
  try {
    const raw = localStorage.getItem('eTestDeletedBooks');
    const parsed = raw ? JSON.parse(raw) : null;
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
};

export const markBookIdAsDeleted = (...ids) => {
  try {
    const current = getDeletedBookIds();
    ids.flat().filter(Boolean).forEach(id => {
      const s = String(id).trim();
      current.add(s);
      const u = toUUID(s);
      if (u) current.add(String(u));
      const clean = s.replace(/^b_/, '').replace(/^book_/, '');
      if (clean && clean !== s) current.add(clean);
    });
    localStorage.setItem('eTestDeletedBooks', JSON.stringify(Array.from(current)));
  } catch {}
};

export function TrackedBookProvider({ children }) {
  const deduplicateBooks = (list) => {
    if (!Array.isArray(list)) return [];
    const map = new Map();
    list.forEach(b => {
      if (!b) return;
      const titleNorm = String(b.title || '').trim().toLowerCase().replace(/\s+/g, ' ');
      const pubNorm = String(b.publisher || '').trim().toLowerCase().replace(/\s+/g, ' ');
      const key = `${titleNorm}___${pubNorm}`;
      if (!map.has(key)) {
        map.set(key, b);
      } else {
        const existing = map.get(key);
        map.set(key, { ...existing, ...b, id: existing.id || b.id });
      }
    });
    return Array.from(map.values());
  };

  const deduplicateTests = (tests) => {
    const map = new Map();
    tests.forEach(t => {
      if (!t) return;
      const bKey = String(t.bookId || t.book_id || '');
      const bCanonical = toUUID(bKey) || bKey;
      const sKey = String(t.subjectId || t.subject_id || t.subjectName || t.subject || 'direct').trim().toLowerCase();
      const topKey = String(t.topicId || t.topic_id || t.topicName || t.topic || 'direct').trim().toLowerCase();
      const nameKey = String(t.name || '').trim().toLowerCase();
      
      const key = `${bCanonical}___${sKey}___${topKey}___${nameKey}`;
      
      if (!map.has(key)) {
        map.set(key, t);
      } else {
        const existing = map.get(key);
        const exTime = new Date(existing.updatedAt || existing.updated_at || existing.createdAt || existing.created_at || 0).getTime();
        const curTime = new Date(t.updatedAt || t.updated_at || t.createdAt || t.created_at || 0).getTime();
        if (curTime > exTime) {
          map.set(key, { ...existing, ...t });
        } else {
          map.set(key, { ...t, ...existing });
        }
      }
    });
    return Array.from(map.values());
  };

  const [books, setBooks] = useState(() => {
    const deletedIds = getDeletedBookIds();
    const saved = localStorage.getItem('eTestTrackedBooks');
    const parsed = saved ? deduplicateBooks(JSON.parse(saved)) : [];
    return parsed.filter(b => b && !b.isDeleted && !b.deleted && !b.deleted_at && !deletedIds.has(String(b.id)) && !(toUUID(b.id) && deletedIds.has(String(toUUID(b.id)))));
  });

  const [bookTests, setBookTests] = useState(() => {
    const deletedIds = getDeletedBookIds();
    const saved = localStorage.getItem('eTestTrackedBookTests');
    const parsed = saved ? deduplicateTests(JSON.parse(saved)) : [];
    return parsed.filter(t => t && !t.isDeleted && !t.deleted && !t.deleted_at && !deletedIds.has(String(t.bookId)) && !(toUUID(t.bookId) && deletedIds.has(String(toUUID(t.bookId)))));
  });

  const [isLoading, setIsLoading] = useState(() => books.length === 0);

  const refreshTrackedBooks = async (force = false) => {
    if (!isSupabaseConfigured()) {
      setIsLoading(false);
      return null;
    }
    
    if (!force && isCacheValid('tracked_books', 30) && books.length > 0 && bookTests.length > 0) {
      setIsLoading(false);
      return { books, bookTests };
    }

    if (!force && _inflightBooksSync) {
      return _inflightBooksSync;
    }

    if (books.length === 0) setIsLoading(true);
    const run = async () => {
      try {
        const res = await dbGetTrackedBooks();
        if (res) {
          touchCache('tracked_books');
          if (res.books) {
            const deletedIds = getDeletedBookIds();
            const cleanBooks = res.books.map(b => {
              const localMatch = (books || []).find(lb => 
                String(lb.id) === String(b.id) || (toUUID(lb.id) && toUUID(lb.id) === toUUID(b.id))
              );
              const titleVal = (b.title && String(b.title).trim() !== '') ? b.title : (localMatch?.title || 'Kitap');
              const pubVal = (b.publisher && String(b.publisher).trim() !== '') ? b.publisher : (localMatch?.publisher || '');
              return {
                ...b,
                title: titleVal,
                publisher: pubVal,
                bookType: b.bookType || b.book_type || b.raw_data?.bookType || (b.isExam || b.isExamBook || b.isPhysicalExam ? 'exam' : 'standard')
              };
            }).filter(b => b && !b.isDeleted && !b.deleted && !b.deleted_at && !deletedIds.has(String(b.id)) && !(toUUID(b.id) && deletedIds.has(String(toUUID(b.id)))));
            const deduped = deduplicateBooks(cleanBooks);
            setBooks(deduped);
            safeSetItem('eTestTrackedBooks', JSON.stringify(deduped));
          }
          if (res.bookTests) {
            const deletedIds = getDeletedBookIds();
            const filteredTests = (res.bookTests || []).filter(t => t && !t.isDeleted && !t.deleted && !t.deleted_at && !deletedIds.has(String(t.bookId)) && !(toUUID(t.bookId) && deletedIds.has(String(toUUID(t.bookId)))));
            const dedupedTests = deduplicateTests(filteredTests);
            setBookTests(dedupedTests);
            safeSetItem('eTestTrackedBookTests', JSON.stringify(dedupedTests));
          }
        }
        return res;
      } finally {
        setIsLoading(false);
        _inflightBooksSync = null;
      }
    };

    _inflightBooksSync = run();
    return _inflightBooksSync;
  };

  useEffect(() => {
    refreshTrackedBooks(false);

    if (!isSupabaseConfigured() || !supabase) return;

    // İki tablo da aynı debounce'ı paylaşır — birden fazla değişiklik gelirse tek fetch
    let debounceTimer = null;
    const debouncedRefresh = () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => refreshTrackedBooks(true), 2000);
    };

    const bookChannel = supabase
      .channel('realtime_books_sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tracked_books' }, debouncedRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tracked_book_tests' }, debouncedRefresh)
      .subscribe();

    return () => {
      clearTimeout(debounceTimer);
      try {
        supabase.removeChannel(bookChannel);
      } catch {}
    };
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      const sanitizedBooks = (books || []).map(book => {
        if (!book) return book;
        const copy = { ...book };
        if (copy.raw_data && Array.isArray(copy.subjects) && copy.subjects.length > 0 && copy.raw_data.subjects) {
          const { subjects: _dupSubjects, ...restRaw } = copy.raw_data;
          copy.raw_data = restRaw;
        }
        if (Array.isArray(copy.subjects)) {
          copy.subjects = copy.subjects.map(subj => {
            if (!subj) return subj;
            const subjCopy = { ...subj };
            if (Array.isArray(subjCopy.topics)) {
              subjCopy.topics = subjCopy.topics.map(top => {
                if (!top) return top;
                const topCopy = { ...top };
                if (Array.isArray(topCopy.tests)) {
                  topCopy.tests = topCopy.tests.map(t => {
                    if (!t) return t;
                    const { questionsList, questions_list, contentPayload, pdfPayload, htmlPayload, ...restTest } = t;
                    return restTest;
                  });
                }
                if (Array.isArray(topCopy.activities)) {
                  topCopy.activities = topCopy.activities.map(act => {
                    if (!act) return act;
                    const { questionsList, questions_list, contentPayload, pdfPayload, htmlPayload, ...restAct } = act;
                    return restAct;
                  });
                }
                return topCopy;
              });
            }
            return subjCopy;
          });
        }
        return copy;
      });

      safeSetItem('eTestTrackedBooks', JSON.stringify(sanitizedBooks));
    }, 400);

    return () => clearTimeout(timer);
  }, [books]);

  useEffect(() => {
    const timer = setTimeout(() => {
      const sanitizedTests = bookTests.map(test => {
        const copy = { ...test };
        delete copy.submissions;
        if (typeof copy.contentPayload === 'string' && copy.contentPayload.length > 500 && !copy.contentPayload.startsWith('http')) {
          copy.contentPayload = '[STORED_IN_INDEXEDDB]';
        }
        if (typeof copy.pdfPayload === 'string' && copy.pdfPayload.length > 500 && !copy.pdfPayload.startsWith('http')) {
          copy.pdfPayload = '[STORED_IN_INDEXEDDB]';
        }
        if (typeof copy.htmlPayload === 'string' && copy.htmlPayload.length > 500 && !copy.htmlPayload.startsWith('http')) {
          copy.htmlPayload = '[STORED_IN_INDEXEDDB]';
        }
        return copy;
      });

      const success = safeSetItem('eTestTrackedBookTests', JSON.stringify(sanitizedTests));
      if (!success) {
        const minimalTests = bookTests.map(t => ({
          id: t.id, bookId: t.bookId, topicId: t.topicId, name: t.name, subjectId: t.subjectId, questionCount: t.questionCount, answerKey: t.answerKey, isOpenEnded: t.isOpenEnded, questionType: t.questionType, optionCount: t.optionCount
        }));
        safeSetItem('eTestTrackedBookTests', JSON.stringify(minimalTests));
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [bookTests]);

  const addTrackedBook = async (bookData) => {
    const newBook = {
      id: `tb_${Math.random().toString(36).substr(2, 6)}_${Date.now()}`,
      createdAt: new Date().toISOString(),
      subjects: [],
      ...bookData
    };
    setBooks(prev => [...prev, newBook]);
    await dbAddTrackedBook(newBook);
    return newBook;
  };

  const updateTrackedBook = async (id, updates) => {
    invalidateCache('tracked_books');
    sessionStorage.removeItem('eTestLastTrackedBooksSync');
    const idStr = String(id);
    const idUuid = toUUID(idStr);
    
    let fullUpdates = { ...updates };
    setBooks(prev => {
      const existingBook = prev.find(book => 
        String(book.id) === idStr || (idUuid && String(book.id) === idUuid) || (toUUID(book.id) && String(toUUID(book.id)) === idUuid)
      );
      if (existingBook) {
        fullUpdates = {
          title: existingBook.title,
          publisher: existingBook.publisher,
          optionCount: existingBook.optionCount,
          bookType: existingBook.bookType,
          pdfUrl: existingBook.pdfUrl,
          maxPage: existingBook.maxPage,
          hideAnswerKey: existingBook.hideAnswerKey,
          subjects: existingBook.subjects,
          ...updates
        };
      }
      const next = prev.map(book => {
        const isMatch = String(book.id) === idStr || (idUuid && String(book.id) === idUuid) || (toUUID(book.id) && String(toUUID(book.id)) === idUuid);
        return isMatch ? { ...book, ...fullUpdates } : book;
      });
      safeSetItem('eTestTrackedBooks', JSON.stringify(next));
      return next;
    });

    if (updates.optionCount !== undefined) {
      const optCountNum = Number(updates.optionCount);
      setBookTests(prev => {
        const next = prev.map(t => {
          const isMatch = String(t.bookId) === idStr || (idUuid && String(t.bookId) === idUuid) || (toUUID(t.bookId) && String(toUUID(t.bookId)) === idUuid);
          return isMatch ? { ...t, optionCount: optCountNum } : t;
        });
        safeSetItem('eTestTrackedBookTests', JSON.stringify(next));
        return next;
      });
    }

    await dbUpdateTrackedBook(id, fullUpdates);
  };

  const deleteTrackedBook = async (id) => {
    sessionStorage.removeItem('eTestLastTrackedBooksSync');
    const idStr = String(id);
    const idUuid = toUUID(idStr);

    const targetBook = (books || []).find(b => String(b.id) === idStr || (idUuid && String(b.id) === idUuid) || (toUUID(b.id) && String(toUUID(b.id)) === idUuid));
    if (targetBook?.title) {
      markBookIdAsDeleted(idStr, idUuid, targetBook.title);
    } else {
      markBookIdAsDeleted(idStr, idUuid);
    }

    // Also mark any homework created for this book as deleted in localStorage
    try {
      const rawHw = localStorage.getItem('eTestHomeworks');
      if (rawHw) {
        const hws = JSON.parse(rawHw);
        const relatedHwIds = hws.filter(h => {
          if (!h) return false;
          if (String(h.bookId) === idStr || (idUuid && String(h.bookId) === idUuid)) return true;
          if (targetBook?.title && h.title && h.title.includes(targetBook.title)) return true;
          return false;
        }).map(h => String(h.id));
        if (relatedHwIds.length > 0) {
          const rawDelHw = localStorage.getItem('eTestDeletedHomeworks');
          const delHwSet = new Set(rawDelHw ? JSON.parse(rawDelHw) : []);
          relatedHwIds.forEach(hid => {
            delHwSet.add(hid);
            const u = toUUID(hid);
            if (u) delHwSet.add(String(u));
          });
          localStorage.setItem('eTestDeletedHomeworks', JSON.stringify(Array.from(delHwSet)));
        }
      }
    } catch {}

    setBooks(prev => {
      const next = prev.filter(b => !(String(b.id) === idStr || (idUuid && String(b.id) === idUuid) || (toUUID(b.id) && String(toUUID(b.id)) === idUuid)));
      safeSetItem('eTestTrackedBooks', JSON.stringify(next));
      return next;
    });

    setBookTests(prev => {
      const next = prev.filter(t => !(String(t.bookId) === idStr || (idUuid && String(t.bookId) === idUuid) || (toUUID(t.bookId) && String(toUUID(t.bookId)) === idUuid)));
      safeSetItem('eTestTrackedBookTests', JSON.stringify(next));
      return next;
    });

    await dbDeleteTrackedBook(id);
  };

  const addTrackedBookTest = async (bookId, testData) => {
    const newTest = {
      id: `tbt_${Math.random().toString(36).substr(2, 6)}_${Date.now()}`,
      bookId,
      createdAt: new Date().toISOString(),
      ...testData
    };
    setBookTests(prev => [...prev, newTest]);
    await dbAddTrackedBookTest(newTest);
    return newTest;
  };

  const batchSaveTrackedBookTests = async (testsList) => {
    if (!Array.isArray(testsList) || testsList.length === 0) return;
    sessionStorage.removeItem('eTestLastTrackedBooksSync');
    
    // 1. Update bookTests map and localStorage
    setBookTests(prev => {
      const map = new Map(prev.map(t => [String(t.id), t]));
      testsList.forEach(t => {
        const idStr = String(t.id);
        const existing = map.get(idStr);
        map.set(idStr, { ...(existing || {}), ...t, id: idStr });
      });
      const next = Array.from(map.values());
      safeSetItem('eTestTrackedBookTests', JSON.stringify(next));
      return next;
    });

    // 2. Also update embedded tests inside books subjects/topics
    const testsMapById = new Map();
    testsList.forEach(t => {
      if (t?.id) {
        testsMapById.set(String(t.id), t);
        const u = toUUID(t.id);
        if (u) testsMapById.set(String(u), t);
      }
    });

    const booksToPersist = [];
    setBooks(prevBooks => {
      const nextBooks = prevBooks.map(b => {
        const bIdStr = String(b.id || '');
        const bUuid = toUUID(bIdStr);
        const bookMatches = testsList.some(t => {
          const tbId = String(t.bookId || t.book_id || '');
          return tbId === bIdStr || (bUuid && (tbId === bUuid || toUUID(tbId) === bUuid));
        });
        if (!bookMatches) return b;

        let changed = false;
        const newSubjects = (b.subjects || []).map(s => {
          let sChanged = false;
          const sIdStr = String(s.id || '');
          const sUuid = toUUID(sIdStr);

          let newTests = (s.tests || []).map(t => {
            const updated = testsMapById.get(String(t.id)) || (toUUID(t.id) && testsMapById.get(String(toUUID(t.id))));
            if (updated) {
              sChanged = true;
              changed = true;
              return { ...t, ...updated, id: t.id };
            }
            return t;
          });

          // Ensure direct tests for this subject are in s.tests
          testsList.forEach(t => {
            const tbId = String(t.bookId || t.book_id || '');
            const isThisBook = tbId === bIdStr || (bUuid && (tbId === bUuid || toUUID(tbId) === bUuid));
            if (!isThisBook) return;

            const tSubId = String(t.subjectId || t.subject_id || '');
            const isThisSubj = tSubId === sIdStr || (sUuid && (tSubId === sUuid || toUUID(tSubId) === sUuid));
            const tTopId = t.topicId ? String(t.topicId) : null;

            if (isThisSubj && (!tTopId || tTopId === 'direct' || tTopId === sIdStr)) {
              const alreadyExists = newTests.some(et => 
                String(et.id) === String(t.id) || 
                (toUUID(et.id) && toUUID(et.id) === toUUID(t.id)) || 
                String(et.name).trim().toLowerCase() === String(t.name).trim().toLowerCase()
              );
              if (!alreadyExists) {
                newTests.push(t);
                sChanged = true;
                changed = true;
              }
            }
          });

          const newTopics = (s.topics || []).map(tp => {
            let tpChanged = false;
            const tpIdStr = String(tp.id || '');
            const tpUuid = toUUID(tpIdStr);

            let newTpTests = (tp.tests || []).map(t => {
              const updated = testsMapById.get(String(t.id)) || (toUUID(t.id) && testsMapById.get(String(toUUID(t.id))));
              if (updated) {
                tpChanged = true;
                changed = true;
                return { ...t, ...updated, id: t.id };
              }
              return t;
            });

            // Ensure topic tests are in tp.tests
            testsList.forEach(t => {
              const tbId = String(t.bookId || t.book_id || '');
              const isThisBook = tbId === bIdStr || (bUuid && (tbId === bUuid || toUUID(tbId) === bUuid));
              if (!isThisBook) return;

              const tTopId = t.topicId ? String(t.topicId) : null;
              const isThisTopic = tTopId && (tTopId === tpIdStr || (tpUuid && (tTopId === tpUuid || toUUID(tTopId) === tpUuid)));

              if (isThisTopic) {
                const alreadyExists = newTpTests.some(et => 
                  String(et.id) === String(t.id) || 
                  (toUUID(et.id) && toUUID(et.id) === toUUID(t.id)) || 
                  String(et.name).trim().toLowerCase() === String(t.name).trim().toLowerCase()
                );
                if (!alreadyExists) {
                  newTpTests.push(t);
                  tpChanged = true;
                  changed = true;
                }
              }
            });

            return tpChanged ? { ...tp, tests: newTpTests } : tp;
          });

          return sChanged || newTopics !== s.topics ? { ...s, tests: newTests, topics: newTopics } : s;
        });

        // Ensure any test in testsList whose subject is missing from newSubjects gets synthesized
        testsList.forEach(t => {
          const tbId = String(t.bookId || t.book_id || '');
          const isThisBook = tbId === bIdStr || (bUuid && (tbId === bUuid || toUUID(tbId) === bUuid));
          if (!isThisBook) return;

          const tSubId = String(t.subjectId || t.subject_id || '');
          if (!tSubId || tSubId === 'null' || tSubId === 'undefined') return;

          const subjExists = newSubjects.some(s => {
            const sIdStr = String(s.id || '');
            return sIdStr === tSubId || (toUUID(sIdStr) && toUUID(sIdStr) === toUUID(tSubId));
          });

          if (!subjExists) {
            let recName = t.subjectName || t.subject || 'Ders';
            if (recName === 'Ders') {
              if (tSubId === 'sub_0') recName = 'Türkçe';
              else if (tSubId === 'sub_1') recName = 'Matematik';
              else if (tSubId === 'sub_2') recName = 'Fen Bilimleri';
              else if (tSubId === 'sub_3') recName = 'Sosyal Bilgiler';
              else if (/matematik|geometri|sayı|problem|kavratan/i.test(t.name || '')) recName = 'Matematik';
              else if (/türkçe|turkce|paragraf|okuma|metin/i.test(t.name || '')) recName = 'Türkçe';
              else if (/fen/i.test(t.name || '')) recName = 'Fen Bilimleri';
              else if (/sosyal/i.test(t.name || '')) recName = 'Sosyal Bilgiler';
            }
            newSubjects.push({
              id: tSubId,
              name: recName,
              topics: [],
              tests: [t]
            });
            changed = true;
          }
        });

        if (changed) {
          booksToPersist.push({ id: b.id, subjects: newSubjects });
        }

        return changed ? { ...b, subjects: newSubjects } : b;
      });
      safeSetItem('eTestTrackedBooks', JSON.stringify(nextBooks));
      return nextBooks;
    });

    for (const item of booksToPersist) {
      try {
        await dbUpdateTrackedBook(item.id, { subjects: item.subjects });
      } catch {}
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('tracked-book-tests-updated', { detail: { tests: testsList } }));
    }

    await dbBatchUpsertTrackedBookTests(testsList);
  };

  const updateTrackedBookTest = async (id, updates) => {
    let updatedObj = null;
    const idStr = String(id);
    const idUuid = toUUID(idStr);
    const nowIso = new Date().toISOString();

    sessionStorage.removeItem('eTestLastTrackedBooksSync');

    setBookTests(prev => {
      let found = false;
      const next = prev.map(test => {
        const isMatch = String(test.id) === idStr || 
                        (idUuid && String(test.id) === idUuid) || 
                        (toUUID(test.id) && String(toUUID(test.id)) === idUuid) ||
                        (updates.name && test.name && String(test.name).trim().toLowerCase() === String(updates.name).trim().toLowerCase() && (String(test.bookId) === String(updates.bookId) || (toUUID(test.bookId) && toUUID(test.bookId) === toUUID(updates.bookId))));
        if (isMatch) {
          found = true;
          updatedObj = { 
            ...test, 
            ...updates, 
            id: test.id, 
            bookId: updates.bookId || test.bookId || test.book_id,
            updatedAt: updates.updatedAt || nowIso
          };
          return updatedObj;
        }
        return test;
      });
      if (!found) {
        updatedObj = { 
          id: idStr, 
          ...updates,
          updatedAt: updates.updatedAt || nowIso
        };
        next.push(updatedObj);
      }
      safeSetItem('eTestTrackedBookTests', JSON.stringify(next));
      return next;
    });

    // Also update embedded test in books subjects/topics
    let bookToPersist = null;
    setBooks(prevBooks => {
      const nextBooks = prevBooks.map(b => {
        let changed = false;
        const newSubjects = (b.subjects || []).map(s => {
          let sChanged = false;
          const matchTestItem = (t) => {
            return String(t.id) === idStr || 
                   (idUuid && String(t.id) === idUuid) || 
                   (toUUID(t.id) && String(toUUID(t.id)) === idUuid) ||
                   (updates.name && t.name && String(t.name).trim().toLowerCase() === String(updates.name).trim().toLowerCase());
          };
          const newTests = (s.tests || []).map(t => {
            if (matchTestItem(t)) {
              sChanged = true;
              changed = true;
              return { ...t, ...updates, id: t.id, updatedAt: updates.updatedAt || nowIso };
            }
            return t;
          });
          const newTopics = (s.topics || []).map(tp => {
            let tpChanged = false;
            const newTpTests = (tp.tests || []).map(t => {
              if (matchTestItem(t)) {
                tpChanged = true;
                changed = true;
                return { ...t, ...updates, id: t.id, updatedAt: updates.updatedAt || nowIso };
              }
              return t;
            });
            return tpChanged ? { ...tp, tests: newTpTests } : tp;
          });
          return sChanged || newTopics !== s.topics ? { ...s, tests: newTests, topics: newTopics } : s;
        });
        if (changed) {
          const updatedBook = { ...b, subjects: newSubjects };
          bookToPersist = updatedBook;
          return updatedBook;
        }
        return b;
      });
      safeSetItem('eTestTrackedBooks', JSON.stringify(nextBooks));
      return nextBooks;
    });

    if (bookToPersist) {
      await dbUpdateTrackedBook(bookToPersist.id, { subjects: bookToPersist.subjects });
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('tracked-book-tests-updated', { detail: { testId: id, test: updatedObj } }));
    }

    if (updatedObj) {
      await dbAddTrackedBookTest(updatedObj);
    }
  };

  const deleteTrackedBookTest = async (id, optionalBookId = null) => {
    sessionStorage.removeItem('eTestLastTrackedBooksSync');
    const idStr = String(id);
    const idUuid = toUUID(idStr);

    setBookTests(prev => {
      const next = prev.filter(t => !(String(t.id) === idStr || (idUuid && String(t.id) === idUuid) || (toUUID(t.id) && String(toUUID(t.id)) === idUuid)));
      safeSetItem('eTestTrackedBookTests', JSON.stringify(next));
      return next;
    });

    const booksToPersist = [];
    setBooks(prevBooks => {
      const nextBooks = prevBooks.map(b => {
        let changed = false;
        const newSubjects = (b.subjects || []).map(s => {
          const newTests = (s.tests || []).filter(t => !(String(t.id) === idStr || (idUuid && String(t.id) === idUuid) || (toUUID(t.id) && String(toUUID(t.id)) === idUuid)));
          const newTopics = (s.topics || []).map(tp => {
            const newTpTests = (tp.tests || []).filter(t => !(String(t.id) === idStr || (idUuid && String(t.id) === idUuid) || (toUUID(t.id) && String(toUUID(t.id)) === idUuid)));
            return newTpTests.length !== (tp.tests || []).length ? { ...tp, tests: newTpTests } : tp;
          });
          if (newTests.length !== (s.tests || []).length || newTopics !== s.topics) {
            changed = true;
            return { ...s, tests: newTests, topics: newTopics };
          }
          return s;
        });
        if (changed) {
          booksToPersist.push({ id: b.id, subjects: newSubjects });
        }
        return changed ? { ...b, subjects: newSubjects } : b;
      });
      safeSetItem('eTestTrackedBooks', JSON.stringify(nextBooks));
      return nextBooks;
    });

    for (const item of booksToPersist) {
      try {
        await dbUpdateTrackedBook(item.id, { subjects: item.subjects });
      } catch {}
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('test-cache-purged', { detail: { testId: id } }));
    }

    await dbDeleteTrackedBookTest(id, optionalBookId);
  };

  const batchDeleteTrackedBookTests = async (testIds = [], optionalBookId = null) => {
    if (!Array.isArray(testIds) || testIds.length === 0) return;
    sessionStorage.removeItem('eTestLastTrackedBooksSync');
    
    const idSet = new Set(testIds.map(String));
    testIds.forEach(tid => {
      const u = toUUID(tid);
      if (u) idSet.add(u);
    });

    setBookTests(prev => {
      const next = prev.filter(t => !idSet.has(String(t.id)) && (!toUUID(t.id) || !idSet.has(toUUID(t.id))));
      safeSetItem('eTestTrackedBookTests', JSON.stringify(next));
      return next;
    });

    const booksToPersist = [];
    setBooks(prevBooks => {
      const nextBooks = prevBooks.map(b => {
        let changed = false;
        const newSubjects = (b.subjects || []).map(s => {
          const newTests = (s.tests || []).filter(t => !idSet.has(String(t.id)) && (!toUUID(t.id) || !idSet.has(toUUID(t.id))));
          const newTopics = (s.topics || []).map(tp => {
            const newTpTests = (tp.tests || []).filter(t => !idSet.has(String(t.id)) && (!toUUID(t.id) || !idSet.has(toUUID(t.id))));
            return newTpTests.length !== (tp.tests || []).length ? { ...tp, tests: newTpTests } : tp;
          });
          if (newTests.length !== (s.tests || []).length || newTopics !== s.topics) {
            changed = true;
            return { ...s, tests: newTests, topics: newTopics };
          }
          return s;
        });
        if (changed) {
          booksToPersist.push({ id: b.id, subjects: newSubjects });
        }
        return changed ? { ...b, subjects: newSubjects } : b;
      });
      safeSetItem('eTestTrackedBooks', JSON.stringify(nextBooks));
      return nextBooks;
    });

    for (const item of booksToPersist) {
      try {
        await dbUpdateTrackedBook(item.id, { subjects: item.subjects });
      } catch {}
    }

    testIds.forEach(tid => {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('test-cache-purged', { detail: { testId: tid } }));
      }
    });

    await dbDeleteTrackedBookTestsBatch(testIds, optionalBookId);
  };

  const value = useMemo(() => ({
    books,
    bookTests,
    isLoading,
    refreshTrackedBooks,
    addTrackedBook,
    updateTrackedBook,
    deleteTrackedBook,
    addTrackedBookTest,
    batchSaveTrackedBookTests,
    updateTrackedBookTest,
    deleteTrackedBookTest,
    batchDeleteTrackedBookTests
  }), [books, bookTests, isLoading]);

  return (
    <TrackedBookContext.Provider value={value}>
      {children}
    </TrackedBookContext.Provider>
  );
}
