import { useState } from 'react'
import { Download, AlertCircle } from 'lucide-react'

export default function HistoricalBackfill() {
  const [days, setDays] = useState(30)
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')

  const handleBackfill = async () => {
    if (days < 1 || days > 90) {
      setError('Days must be between 1 and 90')
      return
    }

    setLoading(true)
    setError('')
    setSuccess(false)

    try {
      const res = await fetch('/api/scrape/historical', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ days }),
      })

      if (res.ok) {
        setSuccess(true)
        setTimeout(() => setSuccess(false), 3000)
      } else {
        setError('Failed to start historical backfill')
      }
    } catch (err) {
      setError('Error: ' + String(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold text-slate-900 mb-8">Historical Backfill</h1>

      <div className="max-w-2xl">
        <div className="bg-white p-8 rounded-lg border border-slate-200 shadow-sm">
          <h2 className="text-xl font-semibold text-slate-900 mb-4">Pull Historical Data</h2>

          <p className="text-slate-600 mb-6">
            Backfill your lead database with historical data from the past 1-90 days. This will scrape
            all lead types for the selected date range across all monitored counties.
          </p>

          {/* Info Box */}
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg mb-6">
            <div className="flex gap-3">
              <AlertCircle className="text-blue-600 flex-shrink-0 mt-0.5" size={20} />
              <div>
                <p className="text-blue-900 font-medium">How it works</p>
                <p className="text-blue-800 text-sm mt-1">
                  Enter the number of days to backfill (1-90). The system will scrape all lead types
                  for each monitored county during that period and add new leads to your database.
                </p>
              </div>
            </div>
          </div>

          {/* Form */}
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Number of Days to Backfill
              </label>
              <div className="flex items-center gap-4">
                <input
                  type="range"
                  min="1"
                  max="90"
                  value={days}
                  onChange={e => setDays(parseInt(e.target.value))}
                  className="flex-1"
                />
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="1"
                    max="90"
                    value={days}
                    onChange={e => setDays(Math.min(90, Math.max(1, parseInt(e.target.value) || 1)))}
                    className="w-20 px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <span className="text-slate-600">days</span>
                </div>
              </div>
              <p className="text-slate-500 text-sm mt-2">
                Will backfill data from {new Date(Date.now() - days * 24 * 60 * 60 * 1000).toLocaleDateString()} to today
              </p>
            </div>

            {/* Monitored Counties */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Monitored Counties</label>
              <div className="space-y-2">
                <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                  <input type="checkbox" checked disabled className="w-4 h-4" />
                  <span className="text-slate-900">Dane County, Wisconsin</span>
                </div>
                <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                  <input type="checkbox" checked disabled className="w-4 h-4" />
                  <span className="text-slate-900">Rock County, Wisconsin</span>
                </div>
                <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                  <input type="checkbox" checked disabled className="w-4 h-4" />
                  <span className="text-slate-900">Door County, Wisconsin</span>
                </div>
              </div>
            </div>

            {/* Lead Types */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Lead Types to Backfill</label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  'Pre-Foreclosure',
                  'Tax Delinquent',
                  'Probate',
                  'Sheriff Sale',
                  'FSBO',
                  'Obituary',
                  'Code Violation',
                  'Divorce',
                  'Fire Damage',
                  'Water Shut-off',
                  'Eviction',
                  'Vacant',
                  'Foreclosure',
                ].map(type => (
                  <div key={type} className="flex items-center gap-2 p-2 bg-slate-50 rounded">
                    <input type="checkbox" checked disabled className="w-4 h-4" />
                    <span className="text-slate-700 text-sm">{type}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-red-900 text-sm">{error}</p>
              </div>
            )}

            {/* Success Message */}
            {success && (
              <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                <p className="text-green-900 text-sm">✅ Historical backfill started! Check Scrape Status for progress.</p>
              </div>
            )}

            {/* Submit Button */}
            <button
              onClick={handleBackfill}
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-slate-400 transition-colors font-medium"
            >
              <Download size={20} />
              {loading ? 'Starting backfill...' : 'Start Historical Backfill'}
            </button>
          </div>

          {/* Info */}
          <div className="mt-8 p-4 bg-slate-50 rounded-lg border border-slate-200">
            <h3 className="font-semibold text-slate-900 mb-2">What happens next?</h3>
            <ul className="text-slate-600 text-sm space-y-1">
              <li>✓ System will scrape all lead types for each county</li>
              <li>✓ New leads will be added to your database</li>
              <li>✓ Duplicate leads will be automatically skipped</li>
              <li>✓ Leads will be enriched with owner/address data</li>
              <li>✓ You can monitor progress in Scrape Status</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
