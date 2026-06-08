import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getApiKey, setApiKey, loadData } from '../services/storage'

export function SettingsPage() {
  const [key, setKey] = useState(getApiKey())
  const [saved, setSaved] = useState(false)

  function handleSave() {
    setApiKey(key.trim())
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  function handleExport() {
    const data = loadData()
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `learning-detector-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  function handleImport() {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.json'
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (!file) return
      const reader = new FileReader()
      reader.onload = () => {
        try {
          const data = JSON.parse(reader.result as string)
          localStorage.setItem('learning-detector-data', JSON.stringify(data))
          setKey(getApiKey())
          alert('数据导入成功')
        } catch {
          alert('导入失败：文件格式不正确')
        }
      }
      reader.readAsText(file)
    }
    input.click()
  }

  function handleClear() {
    if (!confirm('确定删除所有数据吗？此操作不可撤销。')) return
    localStorage.removeItem('learning-detector-data')
    setKey('')
    alert('数据已清除')
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <header className="flex items-center gap-4 mb-8">
        <Link to="/" className="text-sm text-gray-500 hover:text-gray-700">&larr; 返回</Link>
        <h1 className="text-2xl font-bold">设置</h1>
      </header>

      {/* API Key */}
      <section className="bg-white rounded-lg shadow border p-6 mb-6">
        <h2 className="font-semibold mb-2">DeepSeek API Key</h2>
        <p className="text-sm text-gray-500 mb-3">
          用于 AI 生成题目和评分。密钥仅保存在浏览器本地。
        </p>
        <div className="flex gap-2">
          <input
            type="password"
            className="flex-1 px-3 py-2 border rounded"
            placeholder="sk-..."
            value={key}
            onChange={(e) => setKey(e.target.value)}
          />
          <button
            onClick={handleSave}
            className="px-4 py-2 bg-gray-800 text-white rounded hover:bg-gray-700"
          >
            {saved ? '已保存' : '保存'}
          </button>
        </div>
      </section>

      {/* Data Management */}
      <section className="bg-white rounded-lg shadow border p-6 mb-6">
        <h2 className="font-semibold mb-3">数据管理</h2>
        <div className="flex gap-3">
          <button
            onClick={handleExport}
            className="px-4 py-2 bg-gray-100 rounded hover:bg-gray-200"
          >
            导出数据
          </button>
          <button
            onClick={handleImport}
            className="px-4 py-2 bg-gray-100 rounded hover:bg-gray-200"
          >
            导入数据
          </button>
          <button
            onClick={handleClear}
            className="px-4 py-2 bg-red-50 text-red-600 rounded hover:bg-red-100 ml-auto"
          >
            清除所有数据
          </button>
        </div>
      </section>
    </div>
  )
}
