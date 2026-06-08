export type Category = 'skill' | 'mental-model' | 'ai-learning'

export type LevelLabel = '知道' | '理解' | '应用' | '分析' | '创造'

export type QuestionStatus = 'pending' | 'passed' | 'failed'

export interface Question {
  id: string
  type: 'scenario'
  content: string
  userAnswer?: string
  aiFeedback?: string
  aiScore?: number
  selfScore?: number
  status: QuestionStatus
  createdAt: number
}

export interface Level {
  level: number // 1-5
  label: LevelLabel
  passed: boolean
  questions: Question[]
}

export interface Topic {
  id: string
  name: string
  category: Category
  description: string
  currentLevel: number // 1-5
  levels: Level[]
  createdAt: number
}

export interface AppData {
  topics: Topic[]
  deepseekApiKey: string
}
