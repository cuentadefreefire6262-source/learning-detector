import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { getTopics, addTopic, deleteTopic, createDefaultLevels, getTopicProgress, uid } from '../services/storage'
import type { Topic, Category } from '../types'

const CATEGORY_LABELS: Record<Category, string> = {
  skill: '学习技能',
  'mental-model': '思维模型',
  'ai-learning': 'AI 学习',
}

const CATEGORY_COLORS: Record<Category, string> = {
  skill: 'bg-blue-100 text-blue-700',
  'mental-model': 'bg-purple-100 text-purple-700',
  'ai-learning': 'bg-green-100 text-green-700',
}

function useTopics() {
  const [topics, setTopics] = useState(getTopics())
  return {
    topics,
    refresh() { setTopics(getTopics()) },
  }
}

export function TopicListPage() {
  const { topics, refresh } = useTopics()
  const [showNew, setShowNew] = useState(false)
  const [filter, setFilter] = useState<Category | 'all'>('all')
  const [name, setName] = useState('')
  const [category, setCategory] = useState<Category>('skill')
  const [desc, setDesc] = useState('')

  const filtered = useMemo(
    () => (filter === 'all' ? topics : topics.filter((t) => t.category === filter)),
    [topics, filter],
  )

  function handleCreate() {
    if (!name.trim()) return
    const topic: Topic = {
      id: uid(),
      name: name.trim(),
      category,
      description: desc.trim(),
      currentLevel: 1,
      levels: createDefaultLevels(),
      createdAt: Date.now(),
    }
    addTopic(topic)
    refresh()
    setName('')
    setDesc('')
    setShowNew(false)
  }

  function handleDelete(id: string) {
    if (!confirm('确定删除这个主题吗？')) return
    deleteTopic(id)
    refresh()
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <header className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold">学习检测器</h1>
        <Link to="/settings" className="text-sm text-gray-500 hover:text-gray-700">
          设置
        </Link>
      </header>

      {/* Filters */}
      <div className="flex gap-2 mb-6 flex-wrap">
        {(['all', 'skill', 'mental-model', 'ai-learning'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1 rounded-full text-sm transition-colors ${
              filter === f ? 'bg-gray-800 text-white' : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
            }`}
          >
            {f === 'all' ? '全部' : CATEGORY_LABELS[f]}
          </button>
        ))}
      </div>

      {/* Topic Grid */}
      {filtered.length === 0 ? (
        <div className="text-center text-gray-400 py-20">
          还没有主题，点击下方按钮创建第一个
        </div>
      ) : (
        <div className="grid gap-4">
          {filtered.map((t) => (
            <TopicCard key={t.id} topic={t} onDelete={() => handleDelete(t.id)} />
          ))}
        </div>
      )}

      {/* New Topic Form */}
      {showNew && (
        <div className="mt-6 p-4 bg-white rounded-lg shadow border">
          <h3 className="font-semibold mb-3">新建主题</h3>
          <input
            className="w-full px-3 py-2 border rounded mb-3"
            placeholder="主题名称"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <div className="flex gap-2 mb-3">
            {(['skill', 'mental-model', 'ai-learning'] as Category[]).map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={`px-3 py-1 rounded-full text-sm ${
                  category === c ? 'bg-gray-800 text-white' : 'bg-gray-100 text-gray-600'
                }`}
              >
                {CATEGORY_LABELS[c]}
              </button>
            ))}
          </div>
          <input
            className="w-full px-3 py-2 border rounded mb-3"
            placeholder="描述（可选）"
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
          />
          <div className="flex gap-2">
            <button
              onClick={handleCreate}
              className="px-4 py-2 bg-gray-800 text-white rounded hover:bg-gray-700"
            >
              创建
            </button>
            <button
              onClick={() => setShowNew(false)}
              className="px-4 py-2 bg-gray-100 rounded hover:bg-gray-200"
            >
              取消
            </button>
          </div>
        </div>
      )}

      {!showNew && (
        <button
          onClick={() => setShowNew(true)}
          className="mt-6 w-full py-3 border-2 border-dashed border-gray-300 rounded-lg text-gray-400 hover:border-gray-400 hover:text-gray-500 transition-colors"
        >
          + 新建主题
        </button>
      )}
    </div>
  )
}

function TopicCard({ topic, onDelete }: { topic: Topic; onDelete: () => void }) {
  const progress = getTopicProgress(topic)
  return (
    <Link
      to={`/topic/${topic.id}`}
      className="block p-4 bg-white rounded-lg shadow border hover:shadow-md transition-shadow"
    >
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h2 className="font-semibold">{topic.name}</h2>
            <span className={`text-xs px-2 py-0.5 rounded-full ${CATEGORY_COLORS[topic.category]}`}>
              {CATEGORY_LABELS[topic.category]}
            </span>
          </div>
          {topic.description && (
            <p className="text-sm text-gray-500 mb-2">{topic.description}</p>
          )}
          <div className="text-xs text-gray-400">
            等级 {topic.currentLevel}/5 · {progress.pct}% 完成
          </div>
          {progress.total > 0 && (
            <div className="mt-2 w-full h-1.5 bg-gray-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-gray-800 rounded-full transition-all"
                style={{ width: `${progress.pct}%` }}
              />
            </div>
          )}
        </div>
        <button
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            onDelete()
          }}
          className="text-gray-300 hover:text-red-500 text-lg leading-none"
          title="删除"
        >
          ×
        </button>
      </div>
    </Link>
  )
}
