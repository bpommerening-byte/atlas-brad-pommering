import { useState } from 'react'
import { Mail, Send } from 'lucide-react'

export default function Settings() {
  const [emailSending, setEmailSending] = useState(false)
  const [emailSent, setEmailSent] = useState(false)

  const handleTestEmail = async () => {
    setEmailSending(true)
    try {
      const res = await fetch('/api/settings/test-email', { method: 'POST' })
      if (res.ok) {
        setEmailSent(true)
        setTimeout(() => setEmailSent(false), 3000)
      }
    } catch (err) {
      console.error('Error sending test email:', err)
    } finally {
      setEmailSending(false)
    }
  }

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold text-slate-900 mb-8">Settings</h1>

      <div className="max-w-2xl space-y-6">
        {/* Email Configuration */}
        <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <Mail size={24} className="text-blue-600" />
            <h2 className="text-lg font-semibold text-slate-900">Email Configuration</h2>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">SMTP Host</label>
              <input
                type="text"
                disabled
                placeholder="smtp.gmail.com"
                className="w-full px-4 py-2 border border-slate-300 rounded-lg bg-slate-50 text-slate-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">SMTP Port</label>
                <input
                  type="text"
                  disabled
                  placeholder="587"
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg bg-slate-50 text-slate-600"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">SMTP User</label>
                <input
                  type="text"
                  disabled
                  placeholder="your-email@gmail.com"
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg bg-slate-50 text-slate-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Email Recipients</label>
              <input
                type="text"
                disabled
                placeholder="brad@example.com"
                className="w-full px-4 py-2 border border-slate-300 rounded-lg bg-slate-50 text-slate-600"
              />
            </div>

            <button
              onClick={handleTestEmail}
              disabled={emailSending}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-slate-400 transition-colors"
            >
              <Send size={18} />
              {emailSending ? 'Sending...' : 'Send Test Email'}
            </button>

            {emailSent && (
              <p className="text-green-600 text-sm">✅ Test email sent successfully!</p>
            )}
          </div>
        </div>

        {/* API Configuration */}
        <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">API Configuration</h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Skip Trace API Key</label>
              <input
                type="password"
                disabled
                placeholder="••••••••••••••••"
                className="w-full px-4 py-2 border border-slate-300 rounded-lg bg-slate-50 text-slate-600"
              />
              <p className="text-slate-500 text-sm mt-2">
                API keys are stored securely and cannot be edited through the UI.
              </p>
            </div>
          </div>
        </div>

        {/* Scraper Configuration */}
        <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Scraper Configuration</h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Daily Scrape Time</label>
              <input
                type="text"
                disabled
                value="6:00 AM EST"
                className="w-full px-4 py-2 border border-slate-300 rounded-lg bg-slate-50 text-slate-600"
              />
              <p className="text-slate-500 text-sm mt-2">
                Scrapes run automatically every day at 6:00 AM EST.
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Counties</label>
              <div className="space-y-2">
                <div className="flex items-center gap-2 p-3 bg-slate-50 rounded-lg">
                  <input type="checkbox" checked disabled className="w-4 h-4" />
                  <span className="text-slate-900">Dane County, WI</span>
                </div>
                <div className="flex items-center gap-2 p-3 bg-slate-50 rounded-lg">
                  <input type="checkbox" checked disabled className="w-4 h-4" />
                  <span className="text-slate-900">Rock County, WI</span>
                </div>
                <div className="flex items-center gap-2 p-3 bg-slate-50 rounded-lg">
                  <input type="checkbox" checked disabled className="w-4 h-4" />
                  <span className="text-slate-900">Door County, WI</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Data Management */}
        <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Data Management</h2>

          <p className="text-slate-600 text-sm mb-4">
            All lead data is stored permanently in the SQLite database and persists across deployments.
            Data is never automatically deleted during updates or maintenance.
          </p>

          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-blue-900 text-sm">
              💾 <strong>Data Persistence:</strong> Enabled - All data is backed up and persisted.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
