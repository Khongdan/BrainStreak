export const subjects = [
  "Toán",
  "Vật lý",
  "Hóa học",
  "Ngữ văn",
  "Tiếng Anh",
  "Lịch sử",
  "Địa lý",
  "Sinh học",
];

export const subjectColors: Record<string, string> = {
  "Toán": "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
  "Vật lý": "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300",
  "Hóa học": "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300",
  "Ngữ văn": "bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-300",
  "Tiếng Anh": "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-300",
  "Lịch sử": "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300",
  "Địa lý": "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300",
  "Sinh học": "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300",
};

export const difficultyColors: Record<string, string> = {
  "Dễ": "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300",
  "Trung bình": "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300",
  "Khó": "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300",
  "Rất khó": "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300",
};

export interface Question {
  id: number;
  subject: string;
  topic: string;
  difficulty: string;
  year: number;
  text: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
}

export interface Exam {
  id: number;
  title: string;
  subject: string;
  year: number;
  difficulty: string;
  questionCount: number;
  duration: number;
  mode: "practice" | "simulation";
  attempted: boolean;
}

// Không dùng dữ liệu mẫu cứng — toàn bộ dữ liệu lấy từ cơ sở dữ liệu thật của từng tài khoản.
export const questions: Question[] = [];
export const exams: Exam[] = [];
export const scoreOverTime: Record<string, string | number>[] = [];
export const accuracyBySubject: { subject: string; accuracy: number }[] = [];
export const weakTopics: { topic: string; subject: string; questionCount: number; accuracy: number }[] = [];
