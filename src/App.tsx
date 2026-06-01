import { useState, useEffect } from 'react'
import { BarChart3, Settings, RefreshCw, Download, Plus } from 'lucide-react'
import Dashboard from './pages/Dashboard'
import LeadsTable from './pages/LeadsTable'
import LeadDetail from './pages/LeadDetail'
import Settings from './pages/Settings'
import ScrapeStatus from './pages/ScrapeStatus'
import HistoricalBackfill from './pages/HistoricalBackfill'

type Page = 'dashboard' | 'leads' | 'lead-detail' | 'settings' | 'scrape-status' | 'historical'

export default function App() {
  const [currentPage, setCurrentPage] = useState<Page>('dashboard')
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null)
  const [clientName, setClientName] = useState('Atlas')

  useEffect(() => {
    // Fetch client config
    fetch('/api/config')
      .then(res => res.json())
      .then(data => setClientName(data.name))
      .catch(err => console.error('Error fetching config:', err))
  }, [])

  const handleViewLead = (leadId: string) => {
    setSelectedLeadId(leadId)
    setCurrentPage('lead-detail')
  }

  const handleBackToLeads = () => {
    setCurrentPage('leads')
    setSelectedLeadId(null)
  }

  return (
    <div className="flex h-screen bg-slate-50">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200 shadow-sm">
        <div className="p-6 border-b border-slate-200">
          <h1 className="text-2xl font-bold text-slate-900">{clientName}</h1>
          <p className="text-sm text-slate-500 mt-1">Lead Aggregation Platform</p>
        </div>

        <nav className="p-4 space-y-2">
          <button
            onClick={() => setCurrentPage('dashboard')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              currentPage === 'dashboard'
                ? 'bg-blue-50 text-blue-700'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <BarChart3 size={20} />
            <span>Dashboard</span>
          </button>

          <button
            onClick={() => setCurrentPage('leads')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              currentPage === 'leads' || currentPage === 'lead-detail'
                ? 'bg-blue-50 text-blue-700'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Plus size={20} />
            <span>Leads</span>
          </button>

          <button
            onClick={() => setCurrentPage('scrape-status')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              currentPage === 'scrape-status'
                ? 'bg-blue-50 text-blue-700'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <RefreshCw size={20} />
            <span>Scrape Status</span>
          </button>

          <button
            onClick={() => setCurrentPage('historical')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              currentPage === 'historical'
                ? 'bg-blue-50 text-blue-700'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Download size={20} />
            <span>Historical Backfill</span>
          </button>

          <button
            onClick={() => setCurrentPage('settings')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              currentPage === 'settings'
                ? 'bg-blue-50 text-blue-700'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Settings size={20} />
            <span>Settings</span>
          </button>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        {currentPage === 'dashboard' && <Dashboard />}
        {currentPage === 'leads' && <LeadsTable onSelectLead={handleViewLead} />}
        {currentPage === 'lead-detail' && selectedLeadId && (
          <LeadDetail leadId={selectedLeadId} onBack={handleBackToLeads} />
        )}
        {currentPage === 'settings' && <Settings />}
        {currentPage === 'scrape-status' && <ScrapeStatus />}
        {currentPage === 'historical' && <HistoricalBackfill />}
      </main>
    </div>
  )
}
