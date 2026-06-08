import { Routes, Route } from 'react-router-dom'
import { TopicListPage } from './pages/TopicListPage'
import { TopicDetailPage } from './pages/TopicDetailPage'
import { SettingsPage } from './pages/SettingsPage'

export default function App() {
  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <Routes>
        <Route path="/" element={<TopicListPage />} />
        <Route path="/topic/:id" element={<TopicDetailPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Routes>
    </div>
  )
}
