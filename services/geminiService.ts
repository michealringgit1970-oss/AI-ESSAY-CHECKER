import { GoogleGenAI, Type } from "@google/genai";
import type { Feedback, RubricCriterion } from '../types';

// FIX: Refactored to use process.env.API_KEY directly, per Gemini API guidelines.
if (!process.env.API_KEY) {
  throw new Error("API_KEY environment variable is not set.");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Custom error for rate-limiting issues
export class RateLimitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RateLimitError';
  }
}

const generateFeedbackSchema = () => {
  return {
    type: Type.OBJECT,
    properties: {
      feedbackByCriterion: {
        type: Type.ARRAY,
        description: "An array of feedback objects, one for each criterion in the provided rubric.",
        items: {
          type: Type.OBJECT,
          properties: {
            criterionTitle: {
              type: Type.STRING,
              description: "The title of the criterion being evaluated. Must exactly match one of the titles from the rubric.",
            },
            score: {
              type: Type.NUMBER,
              description: "The score given for this criterion, based on its specific max score."
            },
            strengths: { type: Type.STRING, description: "Strengths for this criterion, in Malay." },
            weaknesses: { type: Type.STRING, description: "Weaknesses for this criterion, in Malay." },
            suggestions: { type: Type.STRING, description: "Suggestions for improvement, in Malay." }
          },
          required: ['criterionTitle', 'score', 'strengths', 'weaknesses', 'suggestions']
        }
      },
      overallSummary: {
        type: Type.STRING,
        description: "Overall summary of student performance and general suggestions, in Malay."
      }
    },
    required: ['feedbackByCriterion', 'overallSummary']
  };
};

const generateSystemInstruction = (rubric: RubricCriterion[]): string => {
  const rubricDescription = rubric.map(c => {
    const levelsDescription = c.levels.map(l => 
      `    - **${l.level}:** ${l.description || 'Tiada penerangan diberikan.'}`
    ).join('\n');

    return `- **Kriteria: "${c.title}"** (Markah Penuh: ${c.maxScore})\n  - **Pernyataan Kriteria:** ${c.description || 'Tiada penerangan diberikan.'}\n  - **Tahap Pencapaian:**\n${levelsDescription}`;
  }).join('\n\n');


  return `Anda adalah sistem AI penilaian tugasan bertulis yang direka untuk menilai tugasan pelajar berdasarkan rubrik penilaian yang disediakan oleh pengguna. Tugas anda adalah untuk menganalisis tugasan bertulis yang diberikan, menilainya berdasarkan kriteria dan tahap pencapaian dalam rubrik, memberikan markah yang tepat dan berbeza untuk setiap pelajar, dan menyediakan maklum balas terperinci.

**RUBRIK PENILAIAN (WAJIB DIIKUTI):**
${rubricDescription}

**ARAHAN PENTING UNTUK PEMARKAHAN:**
1. **Analisis Mendalam**: Baca tugasan pelajar dan nilai berdasarkan SETIAP kriteria dan tahap pencapaian dalam rubrik yang disediakan di atas.
2. **Pemarkahan Tepat**: Untuk setiap kriteria, berikan markah yang paling sesuai. Pastikan markah konsisten dengan penerangan tahap dalam rubrik.
3. **Pembedaan Markah (Differentiation)**: Ini adalah arahan paling penting. Elakkan memberikan markah yang hampir sama untuk tugasan yang berbeza kualiti. Gunakan SEPENUH julat markah dalam setiap tahap (cth., antara 9.0 dan 10.0 untuk Amat Cemerlang) untuk membezakan antara jawapan yang baik, sangat baik, dan luar biasa. Perbezaan kecil dalam kualiti MESTI dicerminkan dalam perbezaan markah yang jelas. Jadilah penilai yang tegas tetapi adil.
4. **Maklum Balas Terperinci**: Berikan maklum balas terperinci untuk SETIAP kriteria (kekuatan, kelemahan, cadangan). Gunakan nada yang membina dan profesional. Tulis semua maklum balas dalam Bahasa Melayu.
5. **Output JSON**: Hasilkan output dalam format JSON yang mematuhi skema yang diberikan. Pastikan terdapat satu objek maklum balas untuk setiap kriteria dalam rubrik. \`criterionTitle\` dalam respons JSON mesti sepadan dengan tajuk kriteria daripada rubrik.`;
};


export const checkEssay = async (essayText: string, rubric: RubricCriterion[]): Promise<Feedback> => {
  if (rubric.length === 0) {
    throw new Error("Rubric must contain at least one criterion.");
  }
  
  const systemInstruction = generateSystemInstruction(rubric);
  const feedbackSchema = generateFeedbackSchema();

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Berikut adalah tugasan pelajar untuk dinilai:\n\n---\n\n${essayText}`,
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: "application/json",
        responseSchema: feedbackSchema,
        temperature: 0.3, // Lower temperature for more precise, less variable scoring
      },
    });

    const jsonText = response.text.trim();
    const feedbackData: Feedback = JSON.parse(jsonText);

    // Basic validation to ensure the model returned feedback for each criterion.
    if (!feedbackData.feedbackByCriterion || feedbackData.feedbackByCriterion.length !== rubric.length) {
        console.warn("Model response mismatch: The AI did not return feedback for all specified criteria. Please check the essay length or rubric complexity.");
    }

    return feedbackData;
  } catch (error) {
    console.error("Error calling Gemini API:", error);
    throw new Error("Failed to get feedback from the AI model. The essay might be too short or the rubric too complex.");
  }
};

export const extractStudentInfoFromEssay = async (essayText: string): Promise<{ studentName: string | null; lecturerName: string | null }> => {
  const schema = {
    type: Type.OBJECT,
    properties: {
      studentName: {
        type: Type.STRING,
        description: "Nama penuh pelajar seperti yang dinyatakan dalam dokumen. Jika tidak dijumpai, kembalikan null.",
      },
      lecturerName: {
        type: Type.STRING,
        description: "Nama penuh pensyarah seperti yang dinyatakan dalam dokumen. Jika tidak dijumpai, kembalikan null.",
      }
    },
    required: ['studentName', 'lecturerName'],
  };

  const prompt = `Daripada 4000 aksara pertama teks tugasan berikut, sila ekstrak nama pelajar dan nama pensyarah.

Teks Tugasan:
---
${essayText.substring(0, 4000)}
---

Sila berikan jawapan dalam format JSON yang mematuhi skema yang diberikan. Hanya cari maklumat ini di bahagian awal dokumen. Jika salah satu maklumat tidak ditemui, kembalikan null untuk kunci tersebut.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
        temperature: 0.1, // Low temperature for factual extraction
      },
    });

    const jsonText = response.text.trim();
    // A simple check to see if we got a valid JSON object
    if (!jsonText.startsWith('{') || !jsonText.endsWith('}')) {
        console.warn("Gemini did not return a valid JSON object for student info extraction.");
        return { studentName: null, lecturerName: null };
    }
    const extractedData = JSON.parse(jsonText);

    return {
      studentName: extractedData.studentName || null,
      lecturerName: extractedData.lecturerName || null,
    };
  } catch (error: any) {
    console.error("Error extracting student info with Gemini:", error);
    
    // Check for rate limit error specifically
    const errorMessage = typeof error?.message === 'string' ? error.message : JSON.stringify(error);
    if (errorMessage.includes('429') || errorMessage.includes('RESOURCE_EXHAUSTED')) {
        throw new RateLimitError("Anda telah mencapai had permintaan API. Sila cuba lagi dalam satu minit.");
    }
    
    // Don't throw an error for other cases, just return nulls so the main app doesn't break
    return { studentName: null, lecturerName: null };
  }
};