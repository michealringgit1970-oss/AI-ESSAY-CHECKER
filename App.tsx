import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Header } from './components/Header';
import { EssayInput } from './components/EssayInput';
import { FeedbackDisplay } from './components/FeedbackDisplay';
import { Footer } from './components/Footer';
import { RubricEditor } from './components/RubricEditor';
import { SubmissionHistory } from './components/SubmissionHistory';
import { checkEssay } from './services/geminiService';
import type { Feedback, RubricCriterion, Submission } from './types';

const DEFAULT_RUBRIC: RubricCriterion[] = [
  {
    id: 'crit1_default',
    title: 'HP2: KEMAHIRAN KOGNITIF C5 & KEMAHIRAN INSANIAH KKG2',
    description: 'Menilai keupayaan pelajar untuk berfikir secara kritis, menganalisis, mensintesis, dan menilai maklumat daripada pelbagai sumber.',
    maxScore: 10,
    levels: [
      { id: 'l1_1', level: 'Amat Cemerlang (9.0-10.0)', description: 'Sangat berkeupayaan menilai secara kritis keberkesanan dan kesesuaian dua media pengajaran dan sumber dalam talian dalam konteks pembelajaran berdasarkan instrumen penilaian yang sesuai. Sangat berkeupayaan membuat perkaitan dan menganalisis media pengajaran dan sumber dalam talian berasaskan kriteria dengan jelas, saintifik dan tepat. Berkeupayaan memberikan cadangan yang amat berkesan untuk penambahbaikan sumber yang dikenal pasti untuk kumpulan pelajar yang disasarkan.' },
      { id: 'l1_2', level: 'Cemerlang (7.5-8.9)', description: 'Berkeupayaan menilai secara kritis keberkesanan dan kesesuaian dua media pengajaran dan sumber dalam talian dalam konteks pembelajaran berdasarkan instrumen penilaian yang sesuai. Berkeupayaan membuat perkaitan dan menganalisis media pengajaran dan sumber dalam talian berasaskan kriteria dengan jelas, saintifik dan tepat. Berkeupayaan memberikan cadangan yang berkesan untuk penambahbaikan sumber yang dikenal pasti untuk kumpulan pelajar yang disasarkan.' },
      { id: 'l1_3', level: 'Kepujian (6.0-7.4)', description: 'Sederhana dalam menilai secara kritis keberkesanan dan kesesuaian dua media pengajaran dan sumber dalam talian dengan konteks pembelajaran berdasarkan instrumen penilaian yang sesuai. Berkeupayaan membuat perkaitan dan menganalisis media pengajaran dan sumber dalam talian berasaskan maklumat. Berkeupayaan memberikan cadangan yang agak berkesan untuk penambahbaikan sumber yang dikenal pasti untuk kumpulan pelajar yang disasarkan.' },
      { id: 'l1_4', level: 'Sederhana (5.0-5.9)', description: 'Kurang berkeupayaan dalam menilai secara kritis keberkesanan dan kesesuaian dua media pengajaran dan sumber dalam talian dengan konteks pembelajaran berdasarkan instrumen penilaian yang sesuai. Berkeupayaan membuat perkaitan dan menganalisis media pengajaran dan sumber dalam talian berasaskan maklumat tetapi kurang tepat. Kurang berkeupayaan memberikan cadangan yang berkesan untuk penambahbaikan sumber yang dikenal pasti untuk kumpulan pelajar yang disasarkan.' },
      { id: 'l1_5', level: 'Lemah (<5.0)', description: 'Tidak berkeupayaan menilai secara kritis keberkesanan dan kesesuaian dua media pengajaran dan sumber dalam talian dengan konteks pembelajaran berdasarkan instrumen penilaian yang sesuai. Tidak berkeupayaan membuat perkaitan dan menganalisis media pengajaran dan sumber dalam talian berasaskan maklumat. Tidak berkeupayaan memberikan cadangan yang berkesan untuk penambahbaikan sumber yang dikenal pasti untuk kumpulan pelajar yang disasarkan.' },
    ]
  },
  {
    id: 'crit2_default',
    title: 'HP5: KEMAHIRAN KOMUNIKASI A3 & KEMAHIRAN INSANIAH KMK7',
    description: 'Menilai kejelasan, struktur, dan keberkesanan komunikasi bertulis pelajar dalam menyampaikan idea dan hujah.',
    maxScore: 5,
    levels: [
      { id: 'l2_1', level: 'Amat Cemerlang (4.5-5.0)', description: 'Sangat berkeupayaan dalam menilai kesesuaian sumber berkaitan media pengajaran dan sumber dalam talian yang dikenal pasti. Sangat berkeupayaan memberikan justifikasi dan sumber rujukan yang betul, tepat dan jitu berdasarkan maklumat dan penilaian berkaitan media pengajaran dan sumber dalam talian yang dipilih. Berkeupayaan menulis idea yang asli dengan betul serta menunjukkan penggunaan tatabahasa, laras bahasa dan struktur ayat dengan sangat baik. Isi penulisan yang amat tepat dalam menerangkan hasil penilaian yang kritis dan sangat jelas ke arah pembelajaran bermakna.' },
      { id: 'l2_2', level: 'Cemerlang (3.8-4.4)', description: 'Berkeupayaan dalam menilai kesesuaian sumber berkaitan media pengajaran dan sumber dalam talian yang dikenal pasti. Berkeupayaan memberikan justifikasi dan sumber rujukan yang betul, tepat dan jitu berdasarkan maklumat dan penilaian berkaitan media pengajaran dan sumber dalam talian yang dipilih. Berkeupayaan menulis idea yang asli dan menunjukkan penggunaan tatabahasa, laras bahasa dan struktur ayat dengan baik. Isi penulisan yang tepat dalam menerangkan hasil penilaian yang kritis dan jelas ke arah pembelajaran bermakna.' },
      { id: 'l2_3', level: 'Kepujian (3.0-3.7)', description: 'Masih berkeupayaan dalam menilai kesesuaian sumber berkaitan media pengajaran dan sumber dalam talian yang dikenal pasti. Sederhana dalam memberikan justifikasi dan sumber rujukan yang betul, tepat dan jitu berdasarkan maklumat dan penilaian berkaitan media pengajaran dan sumber dalam talian yang dipilih. Masih berkeupayaan menulis idea yang asli dengan baik serta menunjukkan penggunaan tatabahasa, laras bahasa dan struktur ayat yang baik, namun perlu penambahbaikan. Isi penulisan masih tepat dalam menerangkan hasil penilaian dan ke arah pembelajaran bermakna.' },
      { id: 'l2_4', level: 'Sederhana (2.5-2.9)', description: 'Kurang berkeupayaan dalam menilai kesesuaian media pengajaran dan sumber dalam talian yang dikenal pasti. Kurang berkeupayaan dalam memberikan justifikasi dan sumber rujukan yang betul, tepat dan jitu berdasarkan maklumat dan penilaian berkaitan media pengajaran dan sumber dalam talian yang dipilih. Kurang keupayaan menulis idea yang asli dan kurang menunjukkan penggunaan yang betul dari segi tatabahasa, laras bahasa dan struktur ayat. Isi penulisan yang tidak tepat dalam menerangkan hasil penilaian dan kurang jelas ke arah pembelajaran bermakna.' },
      { id: 'l2_5', level: 'Lemah (<2.5)', description: 'Tidak berkeupayaan dalam menilai kesesuaian media pengajaran dan sumber dalam talian yang dikenal pasti. Tidak berkeupayaan memberikan justifikasi dan sumber rujukan yang betul, tepat dan jitu berdasarkan maklumat dan penilaian berkaitan media pengajaran dan sumber dalam talian yang dipilih. Tidak berkeupayaan menulis idea yang asli dan tidak mampu menunjukkan penggunaan yang betul dari segi tatabahasa, laras bahasa dan struktur ayat. Isi penulisan yang tidak tepat dalam menerangkan hasil penilaian dan tidak jelas ke arah pembelajaran bermakna.' },
    ]
  },
];

const RUBRIC_STORAGE_KEY = 'ai-essay-checker-rubric';
const LECTURER_INFO_STORAGE_KEY = 'ai-essay-checker-lecturer-info';
const SUBMISSIONS_STORAGE_KEY = 'ai-essay-checker-submissions';


const App: React.FC = () => {
  const [essay, setEssay] = useState<string>('');
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  
  const [rubric, setRubric] = useState<RubricCriterion[]>(() => {
    try {
      const savedRubric = localStorage.getItem(RUBRIC_STORAGE_KEY);
      if (savedRubric) {
        const parsed = JSON.parse(savedRubric);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) { console.error("Failed to parse rubric from localStorage", e); }
    return DEFAULT_RUBRIC;
  });

  const [studentInfo, setStudentInfo] = useState(() => {
    try {
      const savedInfo = localStorage.getItem(LECTURER_INFO_STORAGE_KEY);
      if (savedInfo) {
        const parsed = JSON.parse(savedInfo);
        return { name: '', group: parsed.group || '', lecturer: parsed.lecturer || '', title: parsed.title || '' };
      }
    } catch (e) { console.error("Failed to parse lecturer info from localStorage", e); }
    return { name: '', group: '', lecturer: '', title: '' };
  });

  const [submissions, setSubmissions] = useState<Submission[]>(() => {
    try {
      const savedSubmissions = localStorage.getItem(SUBMISSIONS_STORAGE_KEY);
      if (savedSubmissions) {
        const parsed = JSON.parse(savedSubmissions);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) { console.error("Failed to parse submissions from localStorage", e); }
    return [];
  });

  useEffect(() => {
    try {
        const infoToSave = { group: studentInfo.group, lecturer: studentInfo.lecturer, title: studentInfo.title };
        localStorage.setItem(LECTURER_INFO_STORAGE_KEY, JSON.stringify(infoToSave));
    } catch (e) { console.error("Failed to save lecturer info to localStorage", e); }
  }, [studentInfo.group, studentInfo.lecturer, studentInfo.title]);

  const handleSaveRubric = useCallback(() => {
    try { localStorage.setItem(RUBRIC_STORAGE_KEY, JSON.stringify(rubric)); } 
    catch(e) { console.error("Failed to save rubric to localStorage", e); }
  }, [rubric]);

  const handleCheckEssay = useCallback(async () => {
    if (!essay.trim()) {
      setError('Please enter or upload an essay to check.');
      return;
    }
     if (rubric.length === 0 || rubric.some(c => !c.title.trim())) {
      setError('Please define at least one criterion with a title in the rubric.');
      return;
    }
    setIsLoading(true);
    setError(null);
    setFeedback(null);
    try {
      const result = await checkEssay(essay, rubric);
      setFeedback(result);

      const scoreBreakdown = result.feedbackByCriterion.map(fb => {
        const matchingRubric = rubric.find(r => r.title === fb.criterionTitle);
        return {
          criterionTitle: fb.criterionTitle,
          score: fb.score,
          maxScore: matchingRubric ? matchingRubric.maxScore : 0,
        };
      });

      const totalScore = scoreBreakdown.reduce((sum, item) => sum + item.score, 0);
      const totalMaxScore = scoreBreakdown.reduce((sum, item) => sum + item.maxScore, 0);

      const newSubmission: Submission = {
        id: `sub_${Date.now()}`,
        timestamp: new Date().toISOString(),
        studentInfo: { ...studentInfo },
        feedback: result,
        scoreBreakdown,
        totalScore,
        totalMaxScore,
      };

      const updatedSubmissions = [newSubmission, ...submissions];
      setSubmissions(updatedSubmissions);
      localStorage.setItem(SUBMISSIONS_STORAGE_KEY, JSON.stringify(updatedSubmissions));

      setTimeout(() => feedbackRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);

    } catch (e) {
      console.error(e);
      setError((e as Error).message || 'An error occurred while checking the essay. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [essay, rubric, studentInfo, submissions]);

  const handleReset = useCallback(() => {
    setEssay('');
    setFeedback(null);
    setError(null);
    setStudentInfo(prevInfo => ({ ...prevInfo, name: '' }));
  }, []);

  const handleResetRubric = useCallback(() => {
    if (window.confirm("Are you sure you want to reset the rubric to its default state? Your custom changes will be lost.")) {
        setRubric(DEFAULT_RUBRIC);
        localStorage.removeItem(RUBRIC_STORAGE_KEY);
    }
  }, []);
  
  const handleViewSubmission = useCallback((id: string) => {
    const submission = submissions.find(s => s.id === id);
    if (submission) {
      setStudentInfo(submission.studentInfo);
      setFeedback(submission.feedback);
      setTimeout(() => feedbackRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    }
  }, [submissions]);

  const handleDeleteSubmission = useCallback((id: string) => {
    if (window.confirm("Are you sure you want to delete this submission record?")) {
      const updatedSubmissions = submissions.filter(s => s.id !== id);
      setSubmissions(updatedSubmissions);
      localStorage.setItem(SUBMISSIONS_STORAGE_KEY, JSON.stringify(updatedSubmissions));
    }
  }, [submissions]);

  const handleClearHistory = useCallback(() => {
    if (window.confirm("Are you sure you want to delete ALL submission records? This action cannot be undone.")) {
      setSubmissions([]);
      localStorage.removeItem(SUBMISSIONS_STORAGE_KEY);
    }
  }, []);

  return (
    <div className="min-h-screen flex flex-col font-sans text-gray-800 dark:text-gray-200">
      <Header />
      <main className="flex-grow px-4 sm:px-6 lg:px-8 py-8">
        <EssayInput
          essay={essay}
          onEssayChange={setEssay}
          onCheckEssay={handleCheckEssay}
          isLoading={isLoading}
          onError={setError}
          onReset={handleReset}
          studentInfo={studentInfo}
          onStudentInfoChange={setStudentInfo}
        />
        <RubricEditor 
          rubric={rubric} 
          onRubricChange={setRubric}
          onResetRubric={handleResetRubric} 
          onSaveRubric={handleSaveRubric}
        />
        <SubmissionHistory
          submissions={submissions}
          onView={handleViewSubmission}
          onDelete={handleDeleteSubmission}
          onClearAll={handleClearHistory}
        />
        <div ref={feedbackRef}>
          <FeedbackDisplay
            feedback={feedback}
            isLoading={isLoading}
            error={error}
            rubric={rubric}
            studentInfo={studentInfo}
          />
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default App;