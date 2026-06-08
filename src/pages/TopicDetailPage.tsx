import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  getTopic, addQuestion, updateQuestion,
  checkAndAdvanceLevel, getApiKey, uid,
} from '../services/storage'
import { generateQuestion, scoreAnswer } from '../services/ai'
import type { Topic, Question } from '../types'

export function TopicDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [topic, setTopic] = useState<Topic | null>(null)
  const [tab, setTab] = useState<'quiz' | 'manage'>('quiz')

  useEffect(() => {
    if (id) {
      const t = getTopic(id)
      setTopic(t || null)
    }
  }, [id])

  if (!topic) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8">
        <Link to="/" className="text-sm text-gray-500">&larr; 返回</Link>
        <div className="text-center text-gray-400 py-20">主题不存在</div>
      </div>
    )
  }

  const currentLevel = topic.levels[topic.currentLevel - 1]

  function handleAddQuestion(q: Question) {
    addQuestion(topic!.id, topic!.currentLevel, q)
    setTopic(getTopic(topic!.id)!)
  }

  function handleUpdateQuestion(q: Question) {
    updateQuestion(topic!.id, topic!.currentLevel, q.id, q)
    setTopic(getTopic(topic!.id)!)
  }

  function handleAdvance() {
    const advanced = checkAndAdvanceLevel(topic!.id)
    if (advanced) {
      setTopic(getTopic(topic!.id)!)
      alert('恭喜升级！进入下一等级。')
    } else {
      alert('当前等级还有题目未通过，请先完成所有题目。')
    }
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Link to="/" className="text-sm text-gray-500 hover:text-gray-700">&larr; 返回</Link>
        <h1 className="text-xl font-bold">{topic.name}</h1>
        <span className="text-xs text-gray-400">Lv.{topic.currentLevel}/5</span>
      </div>

      {/* Level Progress Bar */}
      <div className="flex gap-2 mb-6">
        {topic.levels.map((lv) => (
          <div key={lv.level} className="flex-1 text-center">
            <div
              className={`h-2 rounded-full mb-1 transition-colors ${
                lv.level < topic.currentLevel
                  ? 'bg-green-500'
                  : lv.level === topic.currentLevel
                    ? 'bg-gray-800'
                    : 'bg-gray-200'
              }`}
            />
            <span className="text-xs text-gray-500">{lv.label}</span>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex border-b mb-6">
        <button
          onClick={() => setTab('quiz')}
          className={`px-4 py-2 text-sm border-b-2 -mb-px ${
            tab === 'quiz' ? 'border-gray-800 font-semibold' : 'border-transparent text-gray-500'
          }`}
        >
          答题
        </button>
        <button
          onClick={() => setTab('manage')}
          className={`px-4 py-2 text-sm border-b-2 -mb-px ${
            tab === 'manage' ? 'border-gray-800 font-semibold' : 'border-transparent text-gray-500'
          }`}
        >
          管理题目
        </button>
      </div>

      {tab === 'quiz' ? (
        <QuizTab
          topic={topic}
          level={currentLevel}
          onUpdateQuestion={handleUpdateQuestion}
          onAdvance={handleAdvance}
        />
      ) : (
        <ManageTab
          topic={topic}
          level={currentLevel}
          onAddQuestion={handleAddQuestion}
        />
      )}
    </div>
  )
}

/* ─── Quiz Tab ─── */
function QuizTab({
  topic, level, onUpdateQuestion, onAdvance,
}: {
  topic: Topic
  level: Topic['levels'][0]
  onUpdateQuestion: (q: Question) => void
  onAdvance: () => void
}) {
  const apiKey = getApiKey()
  const [activeQ, setActiveQ] = useState<string | null>(null)
  const [answer, setAnswer] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  if (level.questions.length === 0) {
    return (
      <div className="text-center text-gray-400 py-12">
        当前等级还没有题目，切换到「管理题目」标签页添加
      </div>
    )
  }

  async function handleSubmit(q: Question) {
    if (!answer.trim()) return
    if (!apiKey) {
      setError('请先在设置页配置 DeepSeek API Key')
      return
    }
    setLoading(true)
    setError('')
    try {
      const result = await scoreAnswer(apiKey, {
        topicName: topic.name,
        level: level.level,
        levelLabel: level.label,
        question: q.content,
        userAnswer: answer.trim(),
      })
      onUpdateQuestion({
        ...q,
        userAnswer: answer.trim(),
        aiFeedback: result.feedback,
        aiScore: result.score,
        status: result.score >= 3 ? 'passed' : 'failed',
      })
      setAnswer('')
    } catch {
      setError('AI 评分失败，请检查 API Key 或网络')
    } finally {
      setLoading(false)
    }
  }

  function handleSelfScore(q: Question, score: number) {
    onUpdateQuestion({ ...q, selfScore: score })
  }

  return (
    <div>
      {error && (
        <div className="mb-4 p-3 bg-red-50 text-red-600 rounded text-sm">{error}</div>
      )}

      <div className="space-y-6">
        {level.questions.map((q) => (
          <div key={q.id} className="bg-white rounded-lg shadow border p-5">
            <div className="flex items-start justify-between mb-3">
              <p className="font-medium leading-relaxed flex-1">{q.content}</p>
              <span className={`ml-3 text-xs px-2 py-0.5 rounded-full shrink-0 ${
                q.status === 'passed' ? 'bg-green-100 text-green-700' :
                q.status === 'failed' ? 'bg-red-100 text-red-700' :
                'bg-gray-100 text-gray-500'
              }`}>
                {q.status === 'passed' ? '已通过' : q.status === 'failed' ? '未通过' : '待答'}
              </span>
            </div>

            {/* Answer area */}
            {activeQ === q.id ? (
              <div>
                <textarea
                  className="w-full px-3 py-2 border rounded mb-3 text-sm"
                  rows={4}
                  placeholder="输入你的回答..."
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  disabled={!!q.userAnswer}
                />
                {!q.userAnswer && (
                  <button
                    onClick={() => handleSubmit(q)}
                    disabled={loading}
                    className="px-4 py-2 bg-gray-800 text-white rounded text-sm hover:bg-gray-700 disabled:opacity-50"
                  >
                    {loading ? 'AI 评分中...' : '提交回答'}
                  </button>
                )}
              </div>
            ) : (
              <button
                onClick={() => {
                  setActiveQ(q.id)
                  setAnswer(q.userAnswer || '')
                  setError('')
                }}
                className="text-sm text-gray-500 hover:text-gray-700"
              >
                {q.userAnswer ? '查看回答' : '开始答题'}
              </button>
            )}

            {/* AI Feedback */}
            {q.aiFeedback && (
              <div className="mt-4 p-3 bg-gray-50 rounded">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-semibold">AI 评分：{q.aiScore}/5</span>
                </div>
                <p className="text-sm text-gray-600 leading-relaxed">{q.aiFeedback}</p>
              </div>
            )}

            {/* Self Score after AI feedback */}
            {q.aiScore !== undefined && (
              <div className="mt-3 flex items-center gap-2">
                <span className="text-xs text-gray-500 selfScore:">自评：</span>
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    key={s}
                    onClick={() => handleSelfScore(q, s)}
                    className={`w-7 h-7 rounded-full text-xs font-medium transition-colors ${
                      q.selfScore === s
                        ? 'bg-gray-800 text-white'
                        : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Advance button */}
      <div className="mt-6 text-center">
        <button
          onClick={onAdvance}
          className="px-6 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition-colors"
        >
          申请升级到下一等级
        </button>
      </div>
    </div>
  )
}

/* ─── Manage Tab ─── */
function ManageTab({
  topic, level, onAddQuestion,
}: {
  topic: Topic
  level: Topic['levels'][0]
  onAddQuestion: (q: Question) => void
}) {
  const apiKey = getApiKey()
  const [manualContent, setManualContent] = useState('')
  const [genLoading, setGenLoading] = useState(false)
  const [genError, setGenError] = useState('')

  async function handleGenerate() {
    if (!apiKey) {
      setGenError('请先在设置页配置 DeepSeek API Key')
      return
    }
    setGenLoading(true)
    setGenError('')
    try {
      const content = await generateQuestion(apiKey, {
        topicName: topic.name,
        category: topic.category,
        level: level.level,
        levelLabel: level.label,
        existingQuestions: level.questions.map((q) => q.content),
      })
      onAddQuestion({
        id: uid(),
        type: 'scenario',
        content,
        status: 'pending',
        createdAt: Date.now(),
      })
    } catch {
      setGenError('生成失败，请检查 API Key 或网络')
    } finally {
      setGenLoading(false)
    }
  }

  function handleManualAdd() {
    if (!manualContent.trim()) return
    onAddQuestion({
      id: uid(),
      type: 'scenario',
      content: manualContent.trim(),
      status: 'pending',
      createdAt: Date.now(),
    })
    setManualContent('')
  }

  return (
    <div>
      {genError && (
        <div className="mb-4 p-3 bg-red-50 text-red-600 rounded text-sm">{genError}</div>
      )}

      {/* AI Generate */}
      <div className="bg-white rounded-lg shadow border p-5 mb-4">
        <h3 className="font-semibold mb-1">AI 生成题目</h3>
        <p className="text-sm text-gray-500 mb-3">
          自动为"第{level.level}级·{level.label}"生成场景题
        </p>
        <button
          onClick={handleGenerate}
          disabled={genLoading}
          className="px-4 py-2 bg-gray-800 text-white rounded text-sm hover:bg-gray-700 disabled:opacity-50"
        >
          {genLoading ? '生成中...' : '生成一道题'}
        </button>
      </div>

      {/* Manual Add */}
      <div className="bg-white rounded-lg shadow border p-5">
        <h3 className="font-semibold mb-3">手动添加题目</h3>
        <textarea
          className="w-full px-3 py-2 border rounded mb-3 text-sm"
          rows={4}
          placeholder="输入场景题描述..."
          value={manualContent}
          onChange={(e) => setManualContent(e.target.value)}
        />
        <button
          onClick={handleManualAdd}
          disabled={!manualContent.trim()}
          className="px-4 py-2 bg-gray-800 text-white rounded text-sm hover:bg-gray-700 disabled:opacity-50"
        >
          添加
        </button>
      </div>

      {/* Question list */}
      {level.questions.length > 0 && (
        <div className="mt-6">
          <h3 className="font-semibold mb-3">
            当前等级题目（{level.questions.length} 道）
          </h3>
          <div className="space-y-2">
            {level.questions.map((q, i) => (
              <div key={q.id} className="p-3 bg-white rounded border text-sm">
                <div className="flex items-start gap-2">
                  <span className="text-gray-400 shrink-0">{i + 1}.</span>
                  <span className="leading-relaxed flex-1">{q.content}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
