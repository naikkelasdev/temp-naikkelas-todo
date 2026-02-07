export enum Category {
  WORK = 'Work',
  PERSONAL = 'Personal',
  WELLNESS = 'Wellness',
  PROJECT = 'Project'
}

export enum Priority {
  HIGH = 'High',
  MEDIUM = 'Medium',
  LOW = 'Low'
}

export interface Task {
  id: string;
  title: string;
  category: Category;
  priority: Priority;
  completed: boolean;
  date: Date;
  startTime?: string; // Format: "HH:MM" 24h
  endTime?: string;   // Format: "HH:MM" 24h
  description?: string;
  status?: 'confirmed' | 'draft'; // New field for smart review flow
}

export type ViewMode = 'list' | 'schedule' | 'calendar' | 'profile' | 'edit-task' | 'login' | 'smart-review';