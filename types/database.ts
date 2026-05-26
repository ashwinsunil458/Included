export type AdaptationLevel = "basic" | "standard" | "advanced";
export type ColorFilter = "none" | "protanopia" | "deuteranopia" | "tritanopia";
export type ThemeMode = "light" | "dark" | "high-contrast";
export type FontSize = "small" | "medium" | "large" | "x-large";

export const DISABILITY_TYPES = {
  VISUAL: "visual_impairment",
  HEARING: "hearing_impairment",
  COGNITIVE: "cognitive_neurodiverse",
  LOW_BANDWIDTH: "low_bandwidth",
} as const;

export type DisabilityType = (typeof DISABILITY_TYPES)[keyof typeof DISABILITY_TYPES];

export type DisabilityDefaults = {
  font_size?: string;
  high_contrast?: boolean;
  dyslexia_font?: boolean;
  reading_level?: string;
  motion_reduction?: boolean;
  tts_speed?: number;
  tts_auto_play?: boolean;
  show_captions?: boolean;
  simplified_layout?: boolean;
  offline_first?: boolean;
};

export interface AccessibilityProfile {
  disability_types: string[];
  font_size: FontSize;
  reading_level: ReadingLevel;
  dyslexia_font: boolean;
  high_contrast: boolean;
  motion_reduction: boolean;
  color_filter: ColorFilter;
  theme: ThemeMode;
  language: string;
  tts_speed: number;
  tts_voice: string;
}

export const DEFAULT_ACCESSIBILITY_PROFILE: AccessibilityProfile = {
  disability_types: [],
  font_size: "medium",
  reading_level: "standard",
  dyslexia_font: false,
  high_contrast: false,
  motion_reduction: false,
  color_filter: "none",
  theme: "light",
  language: "en",
  tts_speed: 1,
  tts_voice: "default",
};

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  onboarding_completed: boolean;
  accessibility_profile: AccessibilityProfile;
  created_at: string;
  updated_at: string;
}

export interface QuizAttempt {
  id: string;
  quiz_id: string;
  user_id: string;
  score: number;
  total: number;
  answers: Record<string, unknown> | null;
  completed_at: string;
}

// ─── Document Types ───────────────────────────────

export type DocumentStatus =
  | 'uploading'
  | 'parsing'
  | 'segmenting'
  | 'simplifying'
  | 'generating_audio'
  | 'creating_pack'
  | 'ready'
  | 'error'

export type Document = {
  id: string
  user_id: string
  title: string | null
  filename: string
  /** Storage object path or URL after upload (DB column: `original_url`) */
  original_url: string | null
  file_type: 'pdf' | 'docx' | null
  file_size: number | null
  status: DocumentStatus
  error_message: string | null
  total_sections: number
  processed_sections: number
  created_at: string
  updated_at: string
}

// ─── Section Types ────────────────────────────────

export type Section = {
  id: string
  document_id: string
  order_index: number
  title: string | null
  raw_text: string
  word_count: number
  created_at: string
}

// ─── Adaptation Types ─────────────────────────────

export type ReadingLevel = 'basic' | 'standard' | 'advanced'

export type GlossaryTerm = {
  term: string
  definition: string
  example: string
}

export type StudyNotes = {
  summary: string
  key_points: string[]
  glossary: GlossaryTerm[]
}

export type Adaptation = {
  id: string
  section_id: string
  level: ReadingLevel
  simplified_text: string | null
  study_notes: StudyNotes | null
  glossary: GlossaryTerm[]
  audio_url: string | null
  created_at: string
  updated_at: string
}

// ─── Translation Types ────────────────────────────

export type Translation = {
  id: string
  section_id: string
  language_code: string
  translated_text: string
  created_at: string
}

// ─── Quiz Types ───────────────────────────────────

export type QuizQuestionType =
  | 'mcq'
  | 'true_false'
  | 'fill_blank'

export type QuizOption = {
  id: string
  text: string
  is_correct: boolean
}

export type QuizQuestion = {
  id: string
  type: QuizQuestionType
  question: string
  options: QuizOption[]
  correct_answer: string
  explanation: string
}

export type Quiz = {
  id: string
  document_id: string
  questions: QuizQuestion[]
  created_at: string
  updated_at: string
}

// ─── Study Pack Types ─────────────────────────────

export type StudyPack = {
  id: string
  document_id: string
  pack_url: string | null
  included_levels: ReadingLevel[]
  included_languages: string[]
  created_at: string
}

// ─── Conversion Types ─────────────────────────────

export type ConversionStepStatus =
  | 'pending'
  | 'active'
  | 'complete'
  | 'error'

export type ConversionStep = {
  id: string
  label: string
  status: ConversionStepStatus
}

export type ConversionProgress = {
  document_id: string
  steps: ConversionStep[]
  current_step: string
  progress_percentage: number
}

export const CONVERSION_STEPS = [
  { id: 'parsing', label: 'Parsing document' },
  { id: 'segmenting', label: 'Segmenting into sections' },
  { id: 'simplifying', label: 'Simplifying content' },
  { id: 'generating_audio', label: 'Generating audio' },
  { id: 'creating_pack', label: 'Creating study pack' },
] as const

// ─── Combined Types ───────────────────────────────

export type DocumentWithSections = Document & {
  sections: Section[]
}

export type SectionWithAdaptations = Section & {
  adaptations: Adaptation[]
}

export type DocumentStatusInfo = {
  status: DocumentStatus
  progress_percentage: number
  current_step: string
  total_sections: number
  processed_sections: number
  error_message: string | null
}

// ─── Dashboard Types ──────────────────────────────

export type DashboardStats = {
  totalDocuments: number
  documentsThisWeek: number
  studyPacksCreated: number
  quizzesCompleted: number
  recentDocuments: Document[]
  firstReadyDocumentId: string | null
}
