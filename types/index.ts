export type InterviewRole =
  | "frontend"
  | "backend"
  | "dsa"
  | "ml"
  | "devops"
  | "fullstack"
  | "system-design";

export type Difficulty = "easy" | "medium" | "hard";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

export type InterviewScorecard = {
  communication: number;
  technical: number;
  problemSolving: number;
  feedback: string;
};
