import type { SimulationSpec } from './simulation';

export type WorkingModelTopic = 'Energy' | 'Chemistry' | 'Robotics' | 'Mechanics';

export type WorkingModelClassLevel =
  | 'Class 8'
  | 'Class 9'
  | 'Class 10'
  | 'Class 11'
  | 'Class 12';

export type WorkingModelCostTier =
  | 'under-500'
  | '500-1000'
  | '1000-2000'
  | 'above-2000';

export type WorkingModelBuildTimeTier = 'quick' | 'half-day' | 'weekend';

export type WorkingModelDifficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export interface WorkingModelPhysicsStep {
  title: string;
  detail: string;
  linkedControlKey?: string;
  linkedLayer?: 'outer' | 'internal' | 'field';
}

export interface WorkingModelPartItem {
  name: string;
  spec: string;
  quantity: string;
  estimatedInr: number;
  note?: string;
}

export interface WorkingModelTroubleshootingItem {
  symptom: string;
  cause: string;
  fix: string;
}

export interface WorkingModelBuildStep {
  stepNumber: number;
  title: string;
  instruction: string;
  tip?: string;
}

export interface WorkingModelVivaQuestion {
  question: string;
  answer: string;
  conceptTag: string;
}

export interface WorkingModelProject {
  slug: string;
  id: string;
  title: string;
  subtitle: string;
  topic: WorkingModelTopic;
  classLevel: WorkingModelClassLevel;
  classBand: string;
  estimatedCostInr: number;
  costRangeLabel: string;
  costTier: WorkingModelCostTier;
  buildTimeMinutes: number;
  buildTimeLabel: string;
  buildTimeTier: WorkingModelBuildTimeTier;
  difficulty: WorkingModelDifficulty;
  thumbnail?: string;
  summary: string;
  spec: SimulationSpec;
  howItWorks: {
    overview: string;
    physicsSteps: WorkingModelPhysicsStep[];
    safetyNote: string;
  };
  partsList: WorkingModelPartItem[];
  troubleshooting: WorkingModelTroubleshootingItem[];
  buildSteps: WorkingModelBuildStep[];
  vivaQuestions: WorkingModelVivaQuestion[];
}
