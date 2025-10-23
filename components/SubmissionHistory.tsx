import React, { useState } from 'react';
import type { Submission } from '../types';

interface SubmissionHistoryProps {
  submissions: Submission[];
  onView: (id: string) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
}

export const SubmissionHistory: React.FC<SubmissionHistoryProps> = ({ submissions, onView, onDelete, onClearAll }) => {
  const [isOpen, setIsOpen] = useState(true);

  const handleDownload = () => {
    if (submissions.length === 0) {
      alert("Tiada sejarah untuk dimuat turun.");
      return;
    }

    const headers = [
      'Tarikh',
      'Nama Pelajar',
      'Kumpulan',
      'Nama Pensyarah',
      'Tajuk Tugasan',
      'Skor Kriteria 1',
      'Maks Kriteria 1',
      'Skor Kriteria 2',
      'Maks Kriteria 2',
      'Jumlah Skor',
      'Jumlah Maks Skor'
    ];

    // Helper to escape commas in CSV fields
    const escapeCsvField = (field: string | number | null | undefined): string => {
      const str = String(field ?? ''); // Convert null/undefined to empty string
      if (str.includes(',')) {
        return `"${str}"`;
      }
      return str;
    };

    const csvRows = [headers.join(',')];

    submissions.forEach(sub => {
      const crit1 = sub.scoreBreakdown?.[0];
      const crit2 = sub.scoreBreakdown?.[1];

      const row = [
        new Date(sub.timestamp).toLocaleDateString('ms-MY'),
        sub.studentInfo.name,
        sub.studentInfo.group,
        sub.studentInfo.lecturer,
        sub.studentInfo.title,
        crit1 ? crit1.score.toFixed(1) : '',
        crit1 ? crit1.maxScore.toFixed(1) : '',
        crit2 ? crit2.score.toFixed(1) : '',
        crit2 ? crit2.maxScore.toFixed(1) : '',
        sub.totalScore.toFixed(1),
        sub.totalMaxScore.toFixed(1)
      ].map(escapeCsvField);
      
      csvRows.push(row.join(','));
    });

    const csvString = csvRows.join('\n');
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', 'sejarah_penyerahan_essay_checker.csv');
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg mb-8">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex justify-between items-center p-6 text-left"
        aria-expanded={isOpen}
        aria-controls="submission-history-panel"
      >
        <div className="flex items-center">
            <h2 className="text-2xl font-semibold text-gray-800 dark:text-white">Sejarah Penyerahan</h2>
            <span className="ml-3 bg-blue-100 text-blue-800 text-xs font-semibold px-2.5 py-0.5 rounded-full dark:bg-blue-900 dark:text-blue-300">
                {submissions.length} Rekod
            </span>
        </div>
        <svg
          className={`h-6 w-6 transform transition-transform text-gray-500 dark:text-gray-400 ${isOpen ? 'rotate-180' : ''}`}
          xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <div id="submission-history-panel" className="px-6 pb-6 pt-0 border-t border-gray-200 dark:border-gray-700">
          {submissions.length === 0 ? (
            <p className="text-center text-gray-500 dark:text-gray-400 py-8">Tiada rekod penyerahan ditemui. Sejarah akan dipaparkan di sini selepas anda menyemak esei.</p>
          ) : (
            <>
              <div className="overflow-x-auto mt-4">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                  <thead className="bg-gray-50 dark:bg-gray-700">
                    <tr>
                      <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Tarikh</th>
                      <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Nama Pelajar</th>
                      <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Tajuk Tugasan</th>
                      <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Kriteria 1</th>
                      <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Kriteria 2</th>
                      <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Jumlah</th>
                      <th scope="col" className="relative px-4 py-3">
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                    {submissions.map((sub) => {
                      const crit1 = sub.scoreBreakdown?.[0];
                      const crit2 = sub.scoreBreakdown?.[1];
                      return (
                        <tr key={sub.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                          <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{new Date(sub.timestamp).toLocaleDateString('ms-MY')}</td>
                          <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{sub.studentInfo.name || '-'}</td>
                          <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400 truncate max-w-xs">{sub.studentInfo.title || '-'}</td>
                          <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400 font-semibold">
                            {crit1 ? `${crit1.score.toFixed(1)} / ${crit1.maxScore.toFixed(1)}` : '-'}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400 font-semibold">
                            {crit2 ? `${crit2.score.toFixed(1)} / ${crit2.maxScore.toFixed(1)}` : '-'}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400 font-bold">{sub.totalScore.toFixed(1)} / {sub.totalMaxScore.toFixed(1)}</td>
                          <td className="px-4 py-3 whitespace-nowrap text-right text-sm font-medium space-x-2">
                            <button onClick={() => onView(sub.id)} className="text-indigo-600 hover:text-indigo-900 dark:text-indigo-400 dark:hover:text-indigo-200">Lihat</button>
                            <button onClick={() => onDelete(sub.id)} className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-200">Padam</button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="mt-4 flex justify-end gap-2">
                <button
                  onClick={handleDownload}
                  disabled={submissions.length === 0}
                  className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-gray-400 disabled:cursor-not-allowed"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    Muat Turun Sejarah
                </button>
                <button
                    onClick={onClearAll}
                    className="inline-flex items-center px-3 py-1.5 border border-red-300 dark:border-red-700 text-xs font-medium rounded-md shadow-sm text-red-700 dark:text-red-300 bg-white dark:bg-gray-800 hover:bg-red-50 dark:hover:bg-red-900/30 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                >
                    Padam Semua Sejarah
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};