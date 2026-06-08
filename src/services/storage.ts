import type { AppData, Topic, Level, Question } from '../types'

const STORAGE_KEY = 'learning-detector-data'

function defaultData(): AppData {
  return { topics: [], deepseekApiKey: '' }
}

export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultData()
    return JSON.parse(raw) as AppData
  } catch {
    return defaultData()
  }
}

function saveData(data: AppData): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}

function update(fn: (data: AppData) => void): AppData {
  const data = loadData()
  fn(data)
  saveData(data)
  return data
}

// Topics
export function getTopics(): Topic[] {
  return loadData().topics
}

export function getTopic(id: string): Topic | undefined {
  return loadData().topics.find((t) => t.id === id)
}

export function addTopic(topic: Topic): void {
  update((d) => { d.topics.push(topic) })
}

export function updateTopic(id: string, patch: Partial<Topic>): void {
  update((d) => {
    const i = d.topics.findIndex((t) => t.id === id)
    if (i !== -1) Object.assign(d.topics[i], patch)
  })
}

export function deleteTopic(id: string): void {
  update((d) => {
    d.topics = d.topics.filter((t) => t.id !== id)
  })
}

// Questions within a level
export function addQuestion(topicId: string, levelNum: number, question: Question): void {
  update((d) => {
    const topic = d.topics.find((t) => t.id === topicId)
    const level = topic?.levels.find((l) => l.level === levelNum)
    if (level) level.questions.push(question)
  })
}

export function updateQuestion(
  topicId: string, levelNum: number, questionId: string, patch: Partial<Question>
): void {
  update((d) => {
    const topic = d.topics.find((t) => t.id === topicId)
    const level = topic?.levels.find((l) => l.level === levelNum)
    const q = level?.questions.find((q) => q.id === questionId)
    if (q) Object.assign(q, patch)
  })
}

// Topic level management
export function checkAndAdvanceLevel(topicId: string): boolean {
  let advanced = false
  update((d) => {
    const topic = d.topics.find((t) => t.id === topicId)
    if (!topic) return
    const currentLevel = topic.levels.find((l) => l.level === topic.currentLevel)
    if (!currentLevel) return
    const allPassed = currentLevel.questions.length > 0 &&
      currentLevel.questions.every((q) => q.status === 'passed')
    if (allPassed && topic.currentLevel < 5) {
      currentLevel.passed = true
      topic.currentLevel++
      advanced = true
    }
  })
  return advanced
}

export function getTopicProgress(topic: Topic): { total: number; passed: number; pct: number } {
  let total = 0, passed = 0
  for (const lv of topic.levels) {
    for (const q of lv.questions) {
      total++
      if (q.status === 'passed') passed++
    }
  }
  return { total, passed, pct: total ? Math.round((passed / total) * 100) : 0 }
}

// API key
export function getApiKey(): string {
  return loadData().deepseekApiKey
}

export function setApiKey(key: string): void {
  update((d) => { d.deepseekApiKey = key })
}

// Generate unique IDs
export function uid(): string {
  return crypto.randomUUID()
}

// Create empty levels for a new topic
export function createDefaultLevels(): Level[] {
  const labels: ['知道', '理解', '应用', '分析', '创造'] = ['知道', '理解', '应用', '分析', '创造']
  return labels.map((label, i) => ({
    level: i + 1,
    label,
    passed: false,
    questions: [],
  }))
}
