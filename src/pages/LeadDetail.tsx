import { useEffect, useState } from 'react'
import { ArrowLeft, Copy } from 'lucide-react'

interface Lead {
  id: string
  county: string
  state: string
  lead_type: string
  owner_name: string
  address: string
  city: string
  zip: string
  mailing_address: string
  mailing_city: string
  mailing_state: string
  mailing_zip: string
  case_number: string
  filing_date: string
  assessed_value: string
  tax_year: string
  lender: string
  loan_amount: string
  sale_date: string
  sale_amount: string
  description: string
  source_url: string
  status: string
  notes: string
  skip_traced: boolean
  st_phone: string
  st_email: string
  st_mailing: string
  created_at: string
  updated_at: string
}

interface LeadDetailProps {
  leadId: string
  onBack: () => void
}

export default function LeadDetail({ leadId, onBack }: LeadDetailProps) {
  const [lead, setLead] = useState<Lead | null>(null)
  const [loading, setLoading] = useState(true)
  const [notes, setNotes] = useState('')
  const [status, setStatus] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetchLead()
  }, [leadId])

  const fetchLead = async () => {
    try {
      const res = await fetch(`/api/leads/${leadId}`)
      const data = await res.json()
      setLead(data)
      setNotes(data.notes || '')
      setStatus(data.status || 'new')
    } catch (err) {
      console.error('Error fetching lead:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    if (!lead) return
    setSaving(true)
    try {
      await fetch(`/api/leads/${lead.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, notes }),
      })
      fetchLead()
    } catch (err) {
      console.error('Error saving lead:', err)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-slate-200 rounded w-1/4"></div>
          <div className="h-64 bg-slate-200 rounded"></div>
        </div>
      </div>
    )
  }

  if (!lead) {
    return (
      <div className="p-8">
        <p className="text-slate-500">Lead not found</p>
      </div>
    )
  }

  return (
    <div className="p-8">
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-6"
      >
        <ArrowLeft size={20} />
        Back to Leads
      </button>

      <div className="grid grid-cols-3 gap-8">
        {/* Main Info */}
        <div className="col-span-2 space-y-6">
          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
            <h1 className="text-2xl font-bold text-slate-900 mb-4">{lead.owner_name || 'Unknown'}</h1>

            <div className="grid grid-cols-2 gap-6">
              <div>
                <p className="text-slate-500 text-sm">Property Address</p>
                <p className="text-slate-900 font-medium mt-1">{lead.address}</p>
                <p className="text-slate-600 text-sm">
                  {lead.city}, {lead.state} {lead.zip}
                </p>
              </div>

              <div>
                <p className="text-slate-500 text-sm">Mailing Address</p>
                <p className="text-slate-900 font-medium mt-1">{lead.mailing_address || '-'}</p>
                <p className="text-slate-600 text-sm">
                  {lead.mailing_city}, {lead.mailing_state} {lead.mailing_zip}
                </p>
              </div>
            </div>
          </div>

          {/* Lead Details */}
          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Lead Details</h2>

            <div className="grid grid-cols-2 gap-6">
              <div>
                <p className="text-slate-500 text-sm">Lead Type</p>
                <p className="text-slate-900 font-medium mt-1">{lead.lead_type}</p>
              </div>
              <div>
                <p className="text-slate-500 text-sm">County</p>
                <p className="text-slate-900 font-medium mt-1">{lead.county}</p>
              </div>
              <div>
                <p className="text-slate-500 text-sm">Case Number</p>
                <p className="text-slate-900 font-medium mt-1">{lead.case_number || '-'}</p>
              </div>
              <div>
                <p className="text-slate-500 text-sm">Filing Date</p>
                <p className="text-slate-900 font-medium mt-1">
                  {lead.filing_date ? new Date(lead.filing_date).toLocaleDateString() : '-'}
                </p>
              </div>
              <div>
                <p className="text-slate-500 text-sm">Assessed Value</p>
                <p className="text-slate-900 font-medium mt-1">${lead.assessed_value || '-'}</p>
              </div>
              <div>
                <p className="text-slate-500 text-sm">Lender</p>
                <p className="text-slate-900 font-medium mt-1">{lead.lender || '-'}</p>
              </div>
            </div>
          </div>

          {/* Skip Trace Info */}
          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Skip Trace Information</h2>

            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                <div>
                  <p className="text-slate-500 text-sm">Phone</p>
                  <p className="text-slate-900 font-medium">{lead.st_phone || 'Not available'}</p>
                </div>
                {lead.st_phone && (
                  <button className="p-2 hover:bg-slate-200 rounded-lg transition-colors">
                    <Copy size={18} className="text-slate-600" />
                  </button>
                )}
              </div>

              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                <div>
                  <p className="text-slate-500 text-sm">Email</p>
                  <p className="text-slate-900 font-medium">{lead.st_email || 'Not available'}</p>
                </div>
                {lead.st_email && (
                  <button className="p-2 hover:bg-slate-200 rounded-lg transition-colors">
                    <Copy size={18} className="text-slate-600" />
                  </button>
                )}
              </div>

              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                <div>
                  <p className="text-slate-500 text-sm">Mailing Info</p>
                  <p className="text-slate-900 font-medium">{lead.st_mailing || 'Not available'}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Status & Notes */}
          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Status & Notes</h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Status</label>
                <select
                  value={status}
                  onChange={e => setStatus(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="new">New</option>
                  <option value="contacted">Contacted</option>
                  <option value="qualified">Qualified</option>
                  <option value="closed">Closed</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Notes</label>
                <textarea
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows={4}
                  placeholder="Add notes about this lead..."
                />
              </div>

              <button
                onClick={handleSave}
                disabled={saving}
                className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-slate-400 transition-colors"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>

          {/* Metadata */}
          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Metadata</h2>

            <div className="space-y-3 text-sm">
              <div>
                <p className="text-slate-500">Created</p>
                <p className="text-slate-900">
                  {new Date(lead.created_at).toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Updated</p>
                <p className="text-slate-900">
                  {new Date(lead.updated_at).toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Skip Traced</p>
                <p className="text-slate-900">{lead.skip_traced ? 'Yes' : 'No'}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
