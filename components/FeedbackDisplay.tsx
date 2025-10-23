import React, { useRef, useState } from 'react';
import type { Feedback, CriterionFeedback, RubricCriterion } from '../types';
import { LoadingSpinner } from './LoadingSpinner';

// Declare libraries from script tags for TypeScript
declare const jspdf: any;
declare const html2canvas: any;

interface StudentInfo {
  name: string;
  group: string;
  lecturer: string;

  title: string;
}
interface FeedbackDisplayProps {
  feedback: Feedback | null;
  isLoading: boolean;
  error: string | null;
  rubric: RubricCriterion[];
  studentInfo: StudentInfo;
}

const getScoreColor = (score: number, maxScore: number) => {
  if (maxScore === 0) return 'text-gray-500';
  const percentage = (score / maxScore) * 100;
  if (percentage >= 90) return 'text-green-500';
  if (percentage >= 75) return 'text-teal-500';
  if (percentage >= 60) return 'text-blue-500';
  if (percentage >= 50) return 'text-yellow-500';
  return 'text-red-500';
};

const CriterionCard: React.FC<{
  feedback: CriterionFeedback;
  maxScore: number;
}> = ({ feedback, maxScore }) => {
  return (
    <div className="bg-gray-50 dark:bg-gray-700/50 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
        <div className="flex flex-col sm:flex-row justify-between sm:items-start mb-4">
            <div>
                <h3 className="text-xl font-bold text-blue-600 dark:text-blue-400">{feedback.criterionTitle}</h3>
            </div>
            <div className="flex items-baseline gap-1 mt-2 sm:mt-0">
                <span className={`text-4xl font-bold ${getScoreColor(feedback.score, maxScore)}`}>
                    {feedback.score.toFixed(1)}
                </span>
                <span className="text-xl font-medium text-gray-400 dark:text-gray-500">/ {maxScore.toFixed(1)}</span>
            </div>
        </div>
      
        <div className="space-y-4">
            <div>
                <h4 className="font-semibold text-green-600 dark:text-green-400">Kekuatan (Strengths)</h4>
                <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{feedback.strengths}</p>
            </div>
            <div>
                <h4 className="font-semibold text-yellow-600 dark:text-yellow-400">Kelemahan (Weaknesses)</h4>
                <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{feedback.weaknesses}</p>
            </div>
            <div>
                <h4 className="font-semibold text-indigo-600 dark:text-indigo-400">Cadangan (Suggestions)</h4>
                <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{feedback.suggestions}</p>
            </div>
        </div>
    </div>
  );
};


export const FeedbackDisplay: React.FC<FeedbackDisplayProps> = ({ feedback, isLoading, error, rubric, studentInfo }) => {
  const reportRef = useRef<HTMLDivElement>(null);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  
  const handleDownloadPdf = async () => {
    if (!reportRef.current || typeof jspdf === 'undefined' || typeof html2canvas === 'undefined') {
        console.error("PDF generation libraries are not loaded or the report element is not available.");
        return;
    }

    setIsDownloadingPdf(true);

    try {
        const canvas = await html2canvas(reportRef.current, {
            scale: 2, // Higher scale for better quality
            useCORS: true,
            logging: false,
        });

        const imgData = canvas.toDataURL('image/png');
        const pdf = new jspdf.jsPDF({
            orientation: 'p',
            unit: 'mm',
            format: 'a4',
        });
        
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = pdf.internal.pageSize.getHeight();
        const canvasWidth = canvas.width;
        const canvasHeight = canvas.height;
        
        const ratio = canvasWidth / pdfWidth;
        const imgHeight = canvasHeight / ratio;

        let heightLeft = imgHeight;
        let position = 0;

        pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, imgHeight);
        heightLeft -= pdfHeight;

        while (heightLeft > 0) {
            position = -heightLeft;
            pdf.addPage();
            pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, imgHeight);
            heightLeft -= pdfHeight;
        }
        
        const fileName = studentInfo.name.trim() 
            ? `Laporan Maklum Balas - ${studentInfo.name.trim()}.pdf`
            : 'Laporan Maklum Balas.pdf';

        pdf.save(fileName);

    } catch (err) {
        console.error("Error generating PDF:", err);
    } finally {
        setIsDownloadingPdf(false);
    }
  };


  if (isLoading) {
    return <LoadingSpinner />;
  }

  if (error) {
    return (
      <div className="mt-8 bg-red-100 dark:bg-red-900 border-l-4 border-red-500 text-red-700 dark:text-red-200 p-4 rounded-md" role="alert">
        <p className="font-bold">Error</p>
        <p>{error}</p>
      </div>
    );
  }

  if (!feedback) {
    return (
      <div className="mt-8 text-center p-8 bg-white dark:bg-gray-800 rounded-lg shadow-lg">
        <p className="text-gray-500 dark:text-gray-400">Your feedback will appear here once you check your essay.</p>
      </div>
    );
  }

  // FIX: Explicitly cast 'val' to string. Object.values() can return `unknown[]`,
  // causing a type error when calling .trim().
  const isStudentInfoProvided = Object.values(studentInfo).some(val => (val as string).trim() !== '');
  
  const totalScore = feedback.feedbackByCriterion.reduce((sum, item) => sum + item.score, 0);
  const totalMaxScore = rubric.reduce((sum, item) => sum + item.maxScore, 0);

  const scoreSummaryItems = feedback.feedbackByCriterion.map((fb, index) => {
    const rubricItem = rubric.find(r => r.title === fb.criterionTitle) || rubric[index];
    if (!rubricItem) return null;

    const label = index === 0 
      ? "Jumlah Kriteria 1" 
      : index === 1 
      ? "Jumlah Kriteria 2" 
      : `Kriteria ${index + 1}`;

    return {
      id: rubricItem.id,
      label,
      score: fb.score,
      maxScore: rubricItem.maxScore
    };
  }).filter((item): item is NonNullable<typeof item> => item !== null);


  return (
    <div className="mt-8">
      <div className="flex justify-end mb-4">
        <button
          onClick={handleDownloadPdf}
          disabled={isDownloadingPdf}
          className="inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
          aria-label="Download feedback as PDF"
        >
          {isDownloadingPdf ? (
            <>
              <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Menjana PDF...
            </>
          ) : (
            <>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Muat Turun PDF
            </>
          )}
        </button>
      </div>
      <div ref={reportRef} className="bg-white dark:bg-gray-800 p-6 sm:p-8 rounded-lg shadow-lg space-y-8 animate-fade-in">
        {isStudentInfoProvided && (
          <div className="border-b border-gray-200 dark:border-gray-700 pb-6">
            <h2 className="text-xl font-semibold text-gray-800 dark:text-white mb-4">Maklumat Pelajar & Tugasan</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
                <div>
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Nama Pelajar</p>
                    <p className="mt-1 text-gray-900 dark:text-gray-100">{studentInfo.name || '—'}</p>
                </div>
                <div>
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Kumpulan</p>
                    <p className="mt-1 text-gray-900 dark:text-gray-100">{studentInfo.group || '—'}</p>
                </div>
                <div>
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Nama Pensyarah</p>
                    <p className="mt-1 text-gray-900 dark:text-gray-100">{studentInfo.lecturer || '—'}</p>
                </div>
                <div>
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Tajuk Tugasan</p>
                    <p className="mt-1 text-gray-900 dark:text-gray-100">{studentInfo.title || '—'}</p>
                </div>
            </div>
          </div>
        )}

        <h2 className="text-2xl font-semibold mb-4 text-gray-800 dark:text-white border-b pb-2 border-gray-200 dark:border-gray-700">Laporan Maklum Balas (Feedback Report)</h2>
        
        <div className="space-y-6">
          {feedback.feedbackByCriterion.map((criterionFeedback) => {
            const rubricItem = rubric.find(r => r.title === criterionFeedback.criterionTitle);
            const maxScore = rubricItem ? rubricItem.maxScore : 0; 

            return (
              <CriterionCard
                  key={criterionFeedback.criterionTitle}
                  feedback={criterionFeedback}
                  maxScore={maxScore}
              />
            );
          })}
        </div>

        {feedback.overallSummary && (
          <div>
            <h3 className="text-xl font-semibold text-gray-800 dark:text-white mb-3">Ringkasan Keseluruhan (Overall Summary)</h3>
            <p className="text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-700/50 p-4 rounded-md border border-gray-200 dark:border-gray-700 whitespace-pre-wrap">
                {feedback.overallSummary}
            </p>
          </div>
        )}
        
        <div className="flex flex-col sm:flex-row justify-between items-start mt-12 pt-6 border-t border-gray-200 dark:border-gray-700 gap-8">
          {/* Left side: Signature */}
          <div className="w-full sm:w-1/2">
            <p className="text-gray-700 dark:text-gray-300">Tandatangan,</p>
            <div className="h-16" />
            <p className="pt-2 border-t border-gray-400 dark:border-gray-500 w-full max-w-xs text-gray-700 dark:text-gray-300">
              ({studentInfo.lecturer || 'Nama Pensyarah'})
            </p>
            <p className="mt-1 text-gray-700 dark:text-gray-300">
              Tarikh: {new Date().toLocaleDateString('ms-MY', { day: '2-digit', month: '2-digit', year: 'numeric' })}
            </p>
          </div>
          
          {/* Right side: Score Summary */}
          <div className="w-full sm:w-1/2 flex justify-end">
            <div className="w-full max-w-sm">
                <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-2 text-left sm:text-right">Rumusan Penuh</h3>
                <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-md border border-gray-200 dark:border-gray-700">
                    <div className="space-y-2 text-gray-700 dark:text-gray-300">
                        {scoreSummaryItems.map(item => (
                            <div key={item.id} className="flex justify-between items-baseline">
                                <span className="text-sm">{item.label}:</span>
                                <span className="font-semibold ml-4 text-sm">{item.score.toFixed(1)} / {item.maxScore.toFixed(1)}</span>
                            </div>
                        ))}
                        <div className="flex justify-between items-baseline font-bold text-base pt-2 border-t border-gray-300 dark:border-gray-600 mt-2">
                            <span>Jumlah Markah:</span>
                            <span className="ml-4">{totalScore.toFixed(1)} / {totalMaxScore.toFixed(1)}</span>
                        </div>
                    </div>
                </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};