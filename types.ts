export interface Task {
  id: string;
  title: string;
  description: string;
  priority: 'high' | 'medium' | 'low';
  status: 'pending' | 'completed';
  category: 'administrative' | 'projects' | 'official' | 'personal';
  dueDate?: string;
  createdAt: string;
}

export interface DocumentDraft {
  id: string;
  title: string;
  content: string;
  type: 'letter' | 'report' | 'memo' | 'proposal';
  recipient?: string;
  createdAt: string;
}

export interface ProjectPhase {
  id: string;
  name: string;
  status: 'pending' | 'in_progress' | 'completed';
  targetDate?: string;
}

export interface ProjectPlan {
  id: string;
  title: string;
  description: string;
  phases: ProjectPhase[];
  status: 'planning' | 'active' | 'archived';
  createdAt: string;
}

export interface IdeaItem {
  id: string;
  title: string;
  description: string;
  potentialBenefits: string;
  status: 'draft' | 'developing' | 'actionable';
  createdAt: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  content: string;
  timestamp: string;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: string;
}

export interface DatabaseState {
  tasks: Task[];
  documents: DocumentDraft[];
  projects: ProjectPlan[];
  ideas: IdeaItem[];
  chats: ChatSession[];
}
