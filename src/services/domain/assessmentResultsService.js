export {
  dbCheckSubmissionsFreshness,
  dbGetSubmissions,
  dbSaveSubmission,
  dbDeleteSubmission,
  dbDeleteSubmissionsForStudentAndTests,
  dbClearHomeworkSubmissionsForStudent,
  dbDeleteSubmissionsByIds,
  dbDeleteBookSubmissionsForEveryone,
  dbClearStudentSubmissions,
  dbGetMockExams,
  dbSaveMockExam,
  dbDeleteMockExam,
  dbSaveMistakeReasons,
  dbGetMistakeReasons,
  dbSaveRemedialRepetition,
  dbRecordDeletedItem,
  dbGetDeletedItems
} from '../supabaseService';
