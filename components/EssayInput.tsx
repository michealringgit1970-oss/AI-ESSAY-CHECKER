import React, { useState, useCallback, useRef } from 'react';
import { Button } from './Button';
import { extractStudentInfoFromEssay, RateLimitError } from '../services/geminiService';

// --- PDF Parsing Utility ---
// Declare pdfjsLib to inform TypeScript that it's available globally from the script tag in index.html
declare const pdfjsLib: any;
if (typeof pdfjsLib !== 'undefined') {
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js`;
}

/**
 * Converts a standard Google Drive sharing link to a direct download link.
 * @param url The original Google Drive URL.
 * @returns A direct download URL or the original URL if it's not a GDrive link.
 */
const getDirectGoogleDriveUrl = (url: string): string => {
  const regex = /drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/;
  const match = url.match(regex);
  if (match && match[1]) {
    const fileId = match[1];
    return `https://drive.google.com/uc?export=download&id=${fileId}`;
  }
  return url;
};

const parsePdfData = async (pdfData: ArrayBuffer): Promise<string> => {
    // 1. Proactively check if the file is a PDF by looking for the "%PDF" magic number
    if (pdfData.byteLength < 4) { // Must be at least 4 bytes for the magic number
      throw new Error("Fail yang dimuat turun terlalu kecil untuk menjadi PDF yang sah.");
    }
    const uint8 = new Uint8Array(pdfData.slice(0, 4));
    const isLikelyPdf = uint8[0] === 0x25 && uint8[1] === 0x50 && uint8[2] === 0x44 && uint8[3] === 0x46; // %PDF

    if (!isLikelyPdf) {
      throw new Error('Fail yang dipilih bukan PDF yang sah. Ia mungkin halaman ralat atau fail yang rosak.');
    }

    // 2. If it looks like a PDF, try to parse it
    try {
      const loadingTask = pdfjsLib.getDocument(pdfData);
      const pdf = await loadingTask.promise;
      let fullText = '';
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        if (!textContent || !textContent.items) continue;
        const pageText = textContent.items.map((item: any) => item.str).join(' ');
        fullText += pageText + '\n\n';
      }
      
      if (!fullText.trim()) {
          throw new Error("PDF ini kelihatan tidak mengandungi teks yang boleh dipilih. Ia mungkin dokumen imej sahaja.");
      }
      return fullText;
    } catch (error: any) {
      console.error('Error parsing PDF data:', error);
      
      if (error.name === 'PasswordException') {
          throw new Error('Fail PDF ini dilindungi kata laluan dan tidak boleh dibaca.');
      }
      if (error.message && error.message.includes("no selectable text")) {
          throw error; // Re-throw our specific "no text" error
      }

      throw new Error('Fail PDF ini kelihatan rosak atau mempunyai struktur tidak sah yang tidak dapat dibaca.');
    }
}


const extractTextFromPdf = async (source: string | ArrayBuffer): Promise<string> => {
    if (typeof source === 'string') {
        const directSource = getDirectGoogleDriveUrl(source);
        let response;
        try {
            response = await fetch(directSource);
            if (!response.ok) {
                throw new Error(`Gagal memuat turun fail. Pelayan memberi respons dengan status ${response.status}. Pastikan pautan boleh diakses secara umum.`);
            }
        } catch (error) {
            console.error('Error fetching PDF:', error);
            throw new Error('Gagal memuat turun PDF daripada pautan. Ini selalunya disebabkan oleh sekatan keselamatan (CORS) pada pelayan fail. Cuba muat turun PDF ke peranti anda dan muat naik terus.');
        }

        const pdfData = await response.arrayBuffer();
        return parsePdfData(pdfData);
    } else {
        return parsePdfData(source);
    }
};
// --- End PDF Parsing Utility ---

interface StudentInfo {
  name: string;
  group: string;
  lecturer: string;
  title: string;
}

interface EssayInputProps {
  essay: string;
  onEssayChange: (text: string) => void;
  onCheckEssay: () => void;
  isLoading: boolean;
  onError: (message: string | null) => void;
  onReset: () => void;
  studentInfo: StudentInfo;
  onStudentInfoChange: (info: StudentInfo) => void;
}


export const EssayInput: React.FC<EssayInputProps> = ({ essay, onEssayChange, onCheckEssay, isLoading, onError, onReset, studentInfo, onStudentInfoChange }) => {
  const [pdfLink, setPdfLink] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isExtractingInfo, setIsExtractingInfo] = useState(false);
  const [isRateLimited, setIsRateLimited] = useState(false);
  
  const wordCount = essay.trim() ? essay.trim().split(/\s+/).length : 0;

  const handleInfoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    onStudentInfoChange({
      ...studentInfo,
      [name]: value,
    });
  };

  const handleTextExtracted = useCallback((text: string) => {
    onEssayChange(text);
  }, [onEssayChange]);

  const handleAutoExtractInfo = useCallback(async () => {
    if (!essay.trim()) {
      setLocalError("Sila muatkan esei sebelum mengekstrak maklumat.");
      return;
    }
    setIsExtractingInfo(true);
    setLocalError(null);
    onError(null);
    try {
      const extracted = await extractStudentInfoFromEssay(essay);
      
      onStudentInfoChange({
        ...studentInfo,
        // Only update fields if they are currently empty, to avoid overwriting user input
        name: studentInfo.name.trim() ? studentInfo.name : (extracted.studentName || ''),
        lecturer: studentInfo.lecturer.trim() ? studentInfo.lecturer : (extracted.lecturerName || ''),
      });
    } catch (e: any) {
      console.error("Failed to extract student info", e);
      if (e.name === 'RateLimitError') {
        setLocalError(e.message);
        setIsRateLimited(true);
        setTimeout(() => setIsRateLimited(false), 60000); // Disable for 60s
      } else {
        setLocalError("Gagal mengekstrak maklumat secara automatik. Sila cuba sebentar lagi atau isi butiran secara manual.");
      }
    } finally {
      setIsExtractingInfo(false);
    }
  }, [essay, studentInfo, onStudentInfoChange, onError]);


  const handleLinkLoad = useCallback(async () => {
    if (!pdfLink.trim()) {
      setLocalError('Sila masukkan pautan PDF yang sah.');
      return;
    }

    setIsParsing(true);
    setLocalError(null);
    onError(null);
    onEssayChange('');
    setSelectedFile(null); // Clear any selected file
    if (fileInputRef.current) fileInputRef.current.value = '';

    try {
      const text = await extractTextFromPdf(pdfLink);
      handleTextExtracted(text);
    } catch (e) {
      setLocalError((e as Error).message);
    } finally {
      setIsParsing(false);
    }
  }, [pdfLink, handleTextExtracted, onError, onEssayChange]);

  const handleFileSelect = useCallback(async (file: File | null) => {
    if (!file) {
      return;
    }
    if (file.type !== 'application/pdf') {
      setLocalError('Sila pilih fail PDF sahaja.');
      return;
    }

    setIsParsing(true);
    setLocalError(null);
    onError(null);
    onEssayChange('');
    setPdfLink(''); // Clear the link input
    setSelectedFile(file);

    try {
      const reader = new FileReader();
      reader.onload = async (event) => {
        try {
          if (event.target?.result instanceof ArrayBuffer) {
            const text = await extractTextFromPdf(event.target.result);
            handleTextExtracted(text);
          } else {
            throw new Error("Gagal membaca fail.");
          }
        } catch (e) {
          setLocalError((e as Error).message);
        } finally {
          setIsParsing(false);
        }
      };
      reader.onerror = () => {
          setLocalError("Ralat berlaku semasa membaca fail.");
          setIsParsing(false);
      };
      reader.readAsArrayBuffer(file);
    } catch (e) {
        setLocalError((e as Error).message);
        setIsParsing(false);
    }
  }, [handleTextExtracted, onError, onEssayChange]);

  const handleClear = () => {
    onReset(); // Clears essay, feedback, global error, and student info
    setPdfLink('');
    setLocalError(null);
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Fix: Explicitly cast 'val' to string to resolve a TypeScript type inference issue where it was considered 'unknown'.
  const isStudentInfoEmpty = Object.values(studentInfo).every(val => (val as string).trim() === '');
  const isClearDisabled = (!essay.trim() && !pdfLink.trim() && !selectedFile && isStudentInfoEmpty) || isLoading || isParsing || isExtractingInfo;


  return (
    <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-lg mb-8">
      <div className="text-center mb-6">
        <h2 className="text-2xl font-semibold text-gray-800 dark:text-white">Penilaian Penulisan Akademik</h2>
      </div>
      
      <div className="mb-6 p-4 border border-gray-200 dark:border-gray-700 rounded-md">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-medium text-gray-700 dark:text-gray-300">
              Maklumat Pelajar & Tugasan
            </h3>
            <button
              onClick={handleAutoExtractInfo}
              disabled={isRateLimited || isLoading || isParsing || isExtractingInfo || !essay.trim()}
              className="inline-flex items-center px-3 py-1 border border-transparent text-xs font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
              title={isRateLimited ? "Had permintaan dicapai. Sila cuba lagi sebentar lagi." : "Cuba ekstrak Nama Pelajar dan Nama Pensyarah secara automatik daripada teks esei"}
            >
              {isRateLimited ? (
                 <>
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span>Sila Tunggu</span>
                </>
              ) : isExtractingInfo ? (
                <>
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span>Mengekstrak...</span>
                </>
              ) : (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                  </svg>
                  <span>Ekstrak Auto</span>
                </>
              )}
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                  <label htmlFor="studentName" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nama Pelajar</label>
                  <input
                      type="text" id="studentName" name="name" value={studentInfo.name} onChange={handleInfoChange}
                      className="block w-full p-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-gray-200"
                      placeholder="e.g., Ali bin Abu" disabled={isLoading || isParsing || isExtractingInfo}
                  />
              </div>
              <div>
                  <label htmlFor="group" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Kumpulan</label>
                  <input
                      type="text" id="group" name="group" value={studentInfo.group} onChange={handleInfoChange}
                      className="block w-full p-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-gray-200"
                      placeholder="e.g., DKA-3B" disabled={isLoading || isParsing || isExtractingInfo}
                  />
              </div>
              <div>
                  <label htmlFor="lecturerName" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nama Pensyarah</label>
                  <input
                      type="text" id="lecturerName" name="lecturer" value={studentInfo.lecturer} onChange={handleInfoChange}
                      className="block w-full p-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-gray-200"
                      placeholder="e.g., Dr. Siti Nurhaliza" disabled={isLoading || isParsing || isExtractingInfo}
                  />
              </div>
               <div>
                  <label htmlFor="assignmentTitle" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Tajuk Tugasan</label>
                  <input
                      type="text" id="assignmentTitle" name="title" value={studentInfo.title} onChange={handleInfoChange}
                      className="block w-full p-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-gray-200"
                      placeholder="e.g., Laporan Akhir Projek Inovasi" disabled={isLoading || isParsing || isExtractingInfo}
                  />
              </div>
          </div>
      </div>
      
      <div className="relative my-6">
        <div className="absolute inset-0 flex items-center" aria-hidden="true">
            <div className="w-full border-t border-gray-300 dark:border-gray-600"></div>
        </div>
        <div className="relative flex justify-center">
            <span className="bg-white dark:bg-gray-800 px-2 text-sm font-bold text-gray-500 dark:text-gray-400">SUMBER ESEI</span>
        </div>
      </div>

      <div className="flex flex-col items-center justify-center">
        <p className="text-gray-600 dark:text-gray-400 mb-4 text-center font-medium">Pilihan 1: Masukkan pautan awam ke fail PDF.</p>
        <div className="w-full max-w-md flex space-x-2">
            <input
                type="url"
                value={pdfLink}
                onChange={(e) => setPdfLink(e.target.value)}
                placeholder="https://.../esai.pdf atau pautan Google Drive"
                className="flex-grow p-3 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-gray-200"
                disabled={isLoading || isParsing || isExtractingInfo}
                aria-label="PDF Link Input"
            />
            <Button onClick={handleLinkLoad} isLoading={isParsing} disabled={isLoading || isExtractingInfo || !pdfLink.trim()}>
                Muat
            </Button>
        </div>
        <p className="text-xs text-gray-400 dark:text-gray-500 mt-2 text-center">Nota: Untuk pautan Google Drive, pastikan ia ditetapkan kepada "Sesiapa sahaja yang mempunyai pautan".</p>
      </div>

      <div className="relative my-6">
        <div className="absolute inset-0 flex items-center" aria-hidden="true">
            <div className="w-full border-t border-gray-300 dark:border-gray-600"></div>
        </div>
        <div className="relative flex justify-center">
            <span className="bg-white dark:bg-gray-800 px-2 text-sm text-gray-500 dark:text-gray-400">ATAU</span>
        </div>
      </div>

      <div className="flex flex-col items-center justify-center">
        <p className="text-gray-600 dark:text-gray-400 mb-4 text-center font-medium">Pilihan 2: Muat naik fail PDF terus.</p>
        <div className="w-full max-w-md">
            <input
                type="file"
                id="pdf-upload"
                ref={fileInputRef}
                className="hidden"
                accept=".pdf,application/pdf"
                onChange={(e) => handleFileSelect(e.target.files ? e.target.files[0] : null)}
                disabled={isLoading || isParsing || isExtractingInfo}
            />
            <label
                htmlFor="pdf-upload"
                className={`w-full cursor-pointer flex items-center justify-center p-3 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-md transition-colors hover:border-blue-500 hover:bg-gray-50 dark:hover:bg-gray-700 ${isLoading || isParsing || isExtractingInfo ? 'cursor-not-allowed opacity-50' : ''}`}
            >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mr-2 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                </svg>
                <span className="text-gray-700 dark:text-gray-300 font-medium">
                    {selectedFile ? selectedFile.name : 'Pilih Fail PDF'}
                </span>
            </label>
        </div>
      </div>

       {localError && <p className="mt-4 text-sm text-red-600 dark:text-red-400 text-center">{localError}</p>}

      <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700 flex justify-between items-center">
        <p className="text-sm text-gray-500 dark:text-gray-400">Bilangan Perkataan: {wordCount}</p>
        <div className="flex items-center space-x-2">
            <button
                onClick={handleClear}
                disabled={isClearDisabled}
                className="inline-flex items-center justify-center px-6 py-3 border border-gray-300 dark:border-gray-500 text-base font-medium rounded-md shadow-sm text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                aria-label="Clear essay and feedback"
            >
                Padam
            </button>
            <Button onClick={onCheckEssay} isLoading={isLoading} disabled={isParsing || isExtractingInfo || !essay.trim()}>
              Semak Esei
            </Button>
        </div>
      </div>
    </div>
  );
};