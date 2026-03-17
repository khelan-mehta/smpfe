import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Download } from 'lucide-react';
import api from '../services/api';

const statusColors = {
  COMPLETED: 'bg-green-100 text-green-700',
  ACTIVE: 'bg-blue-100 text-blue-700',
  ABANDONED: 'bg-gray-100 text-gray-600',
  OVERSTAY: 'bg-red-100 text-red-700',
};

const paymentColors = {
  PAID: 'text-green-600 font-semibold',
  PENDING: 'text-yellow-600',
  FAILED: 'text-red-600',
  WAIVED: 'text-gray-400',
};

export default function SessionHistoryPage() {
  const [plate, setPlate] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['session-history', page, plate, startDate, endDate],
    queryFn: () => api.get(`/sessions/history`, {
      params: { page, limit: 20, plate, startDate: startDate || undefined, endDate: endDate || undefined },
    }).then(r => r.data.data),
  });

  const sessions = data?.sessions || [];

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Session History</h1>
          <p className="text-gray-500 text-sm">All completed parking sessions</p>
        </div>
      </div>

      {/* Filters */}
      <div className="card p-4 flex flex-wrap gap-3 items-center">
        <div className="flex items-center gap-2 flex-1 min-w-48">
          <Search size={14} className="text-gray-400" />
          <input
            className="input border-0 p-0 focus:ring-0 text-sm"
            placeholder="Search plate..."
            value={plate}
            onChange={e => { setPlate(e.target.value); setPage(1); }}
          />
        </div>
        <input type="date" className="input w-auto text-sm" value={startDate} onChange={e => setStartDate(e.target.value)} />
        <input type="date" className="input w-auto text-sm" value={endDate} onChange={e => setEndDate(e.target.value)} />
        <button onClick={() => { setPlate(''); setStartDate(''); setEndDate(''); setPage(1); }}
          className="btn-secondary text-sm">Clear</button>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                {['Plate', 'Slot', 'Entry', 'Exit', 'Duration', 'Amount', 'Payment', 'Status'].map(h => (
                  <th key={h} className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 8 }).map((_, j) => (
                      <td key={j} className="px-4 py-3"><div className="h-4 bg-gray-200 animate-pulse rounded w-16" /></td>
                    ))}
                  </tr>
                ))
              ) : sessions.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-gray-400">No sessions found</td>
                </tr>
              ) : (
                sessions.map(s => (
                  <tr key={s.sessionId} className="hover:bg-gray-50 text-sm">
                    <td className="px-4 py-3">
                      <span className="font-mono font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded">
                        {s.plateNumber}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-700">{s.slotId}</td>
                    <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                      {new Date(s.entryTime).toLocaleDateString('en-IN')} {new Date(s.entryTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                      {s.exitTime ? `${new Date(s.exitTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}` : '—'}
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {s.duration ? `${Math.floor(s.duration / 60)}h ${s.duration % 60}m` : '—'}
                    </td>
                    <td className="px-4 py-3 font-semibold text-gray-900">
                      {s.totalAmount !== undefined ? `₹${s.totalAmount.toLocaleString('en-IN')}` : '—'}
                    </td>
                    <td className={`px-4 py-3 ${paymentColors[s.paymentStatus] || 'text-gray-500'}`}>
                      {s.paymentStatus}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded text-xs font-medium ${statusColors[s.sessionStatus] || 'bg-gray-100 text-gray-600'}`}>
                        {s.sessionStatus}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-between text-sm">
          <span className="text-gray-500">{data?.total || 0} total records</span>
          <div className="flex gap-2">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="btn-secondary px-3 py-1">Prev</button>
            <span className="px-3 py-1 text-gray-700">Page {page} of {data?.pages || 1}</span>
            <button onClick={() => setPage(p => p + 1)} disabled={page >= (data?.pages || 1)} className="btn-secondary px-3 py-1">Next</button>
          </div>
        </div>
      </div>
    </div>
  );
}
