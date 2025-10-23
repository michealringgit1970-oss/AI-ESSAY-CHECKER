export interface RubricLevel {
  id: string;
  level: string; // e.g., 'Amat Cemerlang'
  description: string; // The description for this level
}

export interface RubricCriterion {
  id: string; // To use as a key for mapping in React
  title: string;
  description: string; // Description for the criterion itself
  levels: RubricLevel[];
  maxScore: number;
}

export interface CriterionFeedback {
  criterionTitle: string; // To map back to the RubricCriterion
  score: number;
  strengths: string;
  weaknesses: string;
  suggestions: string;
}

export interface Feedback {
  feedbackByCriterion: CriterionFeedback[];
  overallSummary: string;
}

export interface Submission {
  id: string;
  timestamp: string; // ISO string for date
  studentInfo: {
    name: string;
    group: string;
    lecturer: string;
    title: string;
  };
  feedback: Feedback;
  scoreBreakdown: {
    criterionTitle: string;
    score: number;
    maxScore: number;
  }[];
  totalScore: number;
  totalMaxScore: number;
}
