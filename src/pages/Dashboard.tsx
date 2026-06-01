import { useEffect, useState } from 'react'
import { BarChart3, TrendingUp, Clock, CheckCircle } from 'lucide-react'

interface Stats {
  total: number
  new: number
  contacted: number
  qualified: number
  closed: number
  by_type: Array<{ lead_type: string; count: number }>
  by_county: Array<{ county: string; count: number }>
  last_scrape: any
}

export default function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchStats()
  }, [])

  const fetchStats = async () => {
    try {
      const res = await fetch('/api/stats')
      const data = await res.json()
      setStats(data)
    } catch (err) {
      console.error('Error fetching stats:', err)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-32 bg-slate-200 rounded-lg"></div>
          <div className="grid grid-cols-4 gap-4">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-24 bg-slate-200 rounded-lg"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold text-slate-900 mb-8">Dashboard</h1>

      {/* Key Metrics */}
      <div className="grid grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-500 text-sm font-medium">Total Leads</p>
              <p className="text-3xl font-bold text-slate-900 mt-2">{stats?.total || 0}</p>
            </div>
            <BarChart3 className="text-blue-500" size={32} />
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-500 text-sm font-medium">New Leads</p>
              <p className="text-3xl font-bold text-slate-900 mt-2">{stats?.new || 0}</p>
            </div>
            <TrendingUp className="text-green-500" size={32} />
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-500 text-sm font-medium">Contacted</p>
              <p className="text-3xl font-bold text-slate-900 mt-2">{stats?.contacted || 0}</p>
            </div>
            <Clock className="text-yellow-500" size={32} />
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-500 text-sm font-medium">Qualified</p>
              <p className="text-3xl font-bold text-slate-900 mt-2">{stats?.qualified || 0}</p>
            </div>
            <CheckCircle className="text-purple-500" size={32} />
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-2 gap-6">
        {/* By Type */}
        <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Leads by Type</h2>
          <div className="space-y-3">
            {stats?.by_type.slice(0, 5).map(item => (
              <div key={item.lead_type} className="flex items-center justify-between">
                <span className="text-slate-600 text-sm">{item.lead_type}</span>
                <div className="flex items-center gap-2">
                  <div className="w-32 bg-slate-200 rounded-full h-2">
                    <div
                      className="bg-blue-500 h-2 rounded-full"
                      style={{
                        width: `${Math.min(100, (item.count / (stats?.total || 1)) * 100)}%`,
                      }}
                    ></div>
                  </div>
                  <span className="text-slate-900 font-semibold text-sm w-12 text-right">
                    {item.count}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* By County */}
        <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Leads by County</h2>
          <div className="space-y-3">
            {stats?.by_county.map(item => (
              <div key={item.county} className="flex items-center justify-between">
                <span className="text-slate-600 text-sm">{item.county}</span>
                <div className="flex items-center gap-2">
                  <div className="w-32 bg-slate-200 rounded-full h-2">
                    <div
                      className="bg-green-500 h-2 rounded-full"
                      style={{
                        width: `${Math.min(100, (item.count / (stats?.total || 1)) * 100)}%`,
                      }}
                    ></div>
                  </div>
                  <span className="text-slate-900 font-semibold text-sm w-12 text-right">
                    {item.count}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Last Scrape */}
      {stats?.last_scrape && (
        <div className="mt-6 bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Last Scrape</h2>
          <div className="grid grid-cols-3 gap-6">
            <div>
              <p className="text-slate-500 text-sm">Started</p>
              <p className="text-slate-900 font-medium mt-1">
                {new Date(stats.last_scrape.started_at).toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-slate-500 text-sm">Leads Found</p>
              <p className="text-slate-900 font-medium mt-1">{stats.last_scrape.leads_found}</p>
            </div>
            <div>
              <p className="text-slate-500 text-sm">Status</p>
              <p className="text-slate-900 font-medium mt-1">
                {stats.last_scrape.completed_at ? 'Completed' : 'Running'}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
