import { useState, useEffect } from 'react'
import { RefreshCw, Play } from 'lucide-react'

interface ScrapeRun {
  id: string
  started_at: string
  completed_at: string | null
  leads_found: number
  errors: string
}

export default function ScrapeStatus() {
  const [scrapeRun, setScrapeRun] = useState<ScrapeRun | null>(null)
  const [loading, setLoading] = useState(true)
  const [scraping, setScraping] = useState(false)

  useEffect(() => {
    fetchStatus()
    const interval = setInterval(fetchStatus, 5000)
    return () => clearInterval(interval)
  }, [])

  const fetchStatus = async () => {
    try {
      const res = await fetch('/api/scrape/status')
      const data = await res.json()
      setScrapeRun(data)
    } catch (err) {
      console.error('Error fetching scrape status:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleManualScrape = async () => {
    setScraping(true)
    try {
      await fetch('/api/scrape', { method: 'POST' })
      await new Promise(resolve => setTimeout(resolve, 1000))
      fetchStatus()
    } catch (err) {
      console.error('Error triggering scrape:', err)
    } finally {
      setScraping(false)
    }
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Scrape Status</h1>
        <button
          onClick={handleManualScrape}
          disabled={scraping}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-slate-400 transition-colors"
        >
          <Play size={18} />
          {scraping ? 'Scraping...' : 'Run Manual Scrape'}
        </button>
      </div>

      {loading ? (
        <div className="animate-pulse space-y-4">
          <div className="h-32 bg-slate-200 rounded-lg"></div>
        </div>
      ) : scrapeRun ? (
        <div className="space-y-6">
          {/* Status Overview */}
          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Latest Scrape Run</h2>

            <div className="grid grid-cols-2 gap-6">
              <div>
                <p className="text-slate-500 text-sm">Status</p>
                <p className="text-slate-900 font-medium mt-1">
                  {scrapeRun.completed_at ? (
                    <span className="flex items-center gap-2">
                      <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                      Completed
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <span className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse"></span>
                      Running
                    </span>
                  )}
                </p>
              </div>

              <div>
                <p className="text-slate-500 text-sm">Leads Found</p>
                <p className="text-slate-900 font-medium mt-1">{scrapeRun.leads_found}</p>
              </div>

              <div>
                <p className="text-slate-500 text-sm">Started</p>
                <p className="text-slate-900 font-medium mt-1">
                  {new Date(scrapeRun.started_at).toLocaleString()}
                </p>
              </div>

              <div>
                <p className="text-slate-500 text-sm">Completed</p>
                <p className="text-slate-900 font-medium mt-1">
                  {scrapeRun.completed_at
                    ? new Date(scrapeRun.completed_at).toLocaleString()
                    : 'In progress...'}
                </p>
              </div>
            </div>
          </div>

          {/* Errors */}
          {scrapeRun.errors && (
            <div className="bg-red-50 p-6 rounded-lg border border-red-200">
              <h2 className="text-lg font-semibold text-red-900 mb-4">Errors</h2>
              <pre className="text-red-800 text-sm overflow-auto max-h-48 bg-white p-4 rounded border border-red-200">
                {scrapeRun.errors}
              </pre>
            </div>
          )}

          {/* Schedule Info */}
          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Automatic Schedule</h2>

            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                <span className="text-slate-700">Daily scrape time</span>
                <span className="font-medium text-slate-900">6:00 AM EST</span>
              </div>

              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                <span className="text-slate-700">Frequency</span>
                <span className="font-medium text-slate-900">Every day</span>
              </div>

              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                <span className="text-slate-700">Email reports</span>
                <span className="font-medium text-slate-900">Enabled</span>
              </div>
            </div>

            <p className="text-slate-500 text-sm mt-4">
              Scrapes run automatically every day at 6:00 AM EST and email reports are sent with new leads.
            </p>
          </div>

          {/* Counties */}
          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Monitored Counties</h2>

            <div className="space-y-2">
              <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                <span className="text-slate-900">Dane County, Wisconsin</span>
              </div>
              <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                <span className="text-slate-900">Rock County, Wisconsin</span>
              </div>
              <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                <span className="text-slate-900">Door County, Wisconsin</span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white p-8 rounded-lg border border-slate-200 shadow-sm text-center">
          <p className="text-slate-500">No scrape runs yet. Click "Run Manual Scrape" to start.</p>
        </div>
      )}
    </div>
  )
}
