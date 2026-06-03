import type { InterviewRole } from "@/types";

export const INTERVIEW_ROLES: InterviewRole[] = [
  "frontend",
  "backend",
  "dsa",
  "ml",
  "devops",
  "fullstack",
  "system-design",
];

export const ROLE_LABELS: Record<InterviewRole, string> = {
  frontend: "Frontend",
  backend: "Backend",
  dsa: "DSA",
  ml: "ML",
  devops: "DevOps",
  fullstack: "Fullstack",
  "system-design": "System Design",
} as const;

export const PRESET_PROMPTS: Record<InterviewRole, readonly [string, string]> = {
  frontend: ["Ask me a React question", "Give me a DSA problem"],
  backend: ["Ask me a system design question", "Give me a coding challenge"],
  dsa: ["Give me a DSA problem", "Ask me to explain complexity"],
  ml: ["Ask me an ML concept question", "Give me a practical problem"],
  devops: ["Ask me about CI/CD", "Give me an infrastructure scenario"],
  fullstack: ["Ask me a full-stack question", "Give me a system design problem"],
  "system-design": ["Give me a system design problem", "Ask me to scale an API"],
} as const;
