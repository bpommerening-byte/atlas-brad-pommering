import { useState, useEffect } from 'react'
import { Search, Download, Filter } from 'lucide-react'

interface Lead {
  id: string
  county: string
  lead_type: string
  owner_name: string
  address: string
  city: string
  status: string
  created_at: string
}

interface LeadsTableProps {
  onSelectLead: (leadId: string) => void
}

export default function LeadsTable({ onSelectLead }: LeadsTableProps) {
  const [leads, setLeads] = useState<Lead[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [county, setCounty] = useState('')
  const [leadType, setLeadType] = useState('')
  const [status, setStatus] = useState('')

  useEffect(() => {
    fetchLeads()
  }, [county, leadType, status, search])

  const fetchLeads = async () => {
    try {
      const params = new URLSearchParams()
      if (county) params.append('county', county)
      if (leadType) params.append('lead_type', leadType)
      if (status) params.append('status', status)
      if (search) params.append('search', search)

      const res = await fetch(`/api/leads?${params}`)
      const data = await res.json()
      setLeads(data.leads)
    } catch (err) {
      console.error('Error fetching leads:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleExport = async () => {
    const params = new URLSearchParams()
    if (county) params.append('county', county)
    if (leadType) params.append('lead_type', leadType)
    if (status) params.append('status', status)

    window.location.href = `/api/leads/export?${params}`
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Leads</h1>
        <button
          onClick={handleExport}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Download size={18} />
          Export CSV
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm mb-6">
        <div className="flex gap-4 items-end">
          <div className="flex-1">
            <label className="block text-sm font-medium text-slate-700 mb-2">Search</label>
            <div className="relative">
              <Search className="absolute left-3 top-3 text-slate-400" size={18} />
              <input
                type="text"
                placeholder="Owner name, address, case number..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">County</label>
            <select
              value={county}
              onChange={e => setCounty(e.target.value)}
              className="px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Counties</option>
              <option value="Dane">Dane</option>
              <option value="Rock">Rock</option>
              <option value="Door">Door</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Lead Type</label>
            <select
              value={leadType}
              onChange={e => setLeadType(e.target.value)}
              className="px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Types</option>
              <option value="Pre-Foreclosure">Pre-Foreclosure</option>
              <option value="Tax Delinquent">Tax Delinquent</option>
              <option value="Probate">Probate</option>
              <option value="Sheriff Sale">Sheriff Sale</option>
              <option value="FSBO">FSBO</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Status</label>
            <select
              value={status}
              onChange={e => setStatus(e.target.value)}
              className="px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Statuses</option>
              <option value="new">New</option>
              <option value="contacted">Contacted</option>
              <option value="qualified">Qualified</option>
              <option value="closed">Closed</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-slate-500">Loading leads...</div>
        ) : leads.length === 0 ? (
          <div className="p-8 text-center text-slate-500">No leads found</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-slate-900">
                    Owner Name
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-slate-900">
                    Address
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-slate-900">
                    Lead Type
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-slate-900">
                    County
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-slate-900">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-slate-900">
                    Date
                  </th>
                </tr>
              </thead>
              <tbody>
                {leads.map(lead => (
                  <tr
                    key={lead.id}
                    onClick={() => onSelectLead(lead.id)}
                    className="border-b border-slate-200 hover:bg-slate-50 cursor-pointer transition-colors"
                  >
                    <td className="px-6 py-4 text-sm text-slate-900">{lead.owner_name || '-'}</td>
                    <td className="px-6 py-4 text-sm text-slate-600">{lead.address || '-'}</td>
                    <td className="px-6 py-4 text-sm">
                      <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                        {lead.lead_type}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600">{lead.county}</td>
                    <td className="px-6 py-4 text-sm">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-medium ${
                          lead.status === 'new'
                            ? 'bg-green-100 text-green-700'
                            : lead.status === 'contacted'
                              ? 'bg-yellow-100 text-yellow-700'
                              : lead.status === 'qualified'
                                ? 'bg-blue-100 text-blue-700'
                                : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {lead.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600">
                      {new Date(lead.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
