// ============================================================
// ACTIVE SESSIONS PAGE
// ============================================================
import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, Clock, Car, MapPin, RefreshCw } from 'lucide-react';
import api from '../services/api';
import { useSocketEvent } from '../services/socket';
import { formatDistanceToNow } from 'date-fns';

const ActiveSessionRow = ({ session }) => {
  const liveFee = session.liveFee || {};

  return (
    <tr className="hover:bg-gray-50 transition-colors">
      <td className="px-4 py-3">
        <span className="font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded text-sm">
          {session.plateNumber}
        </span>
      </td>
      <td className="px-4 py-3">
        <span className="font-medium text-sm">{session.slotId}</span>
      </td>
      <td className="px-4 py-3 text-sm text-gray-600">
        {new Date(session.entryTime).toLocaleTimeString('en-IN')}
      </td>
      <td className="px-4 py-3 text-sm text-gray-600">
        {formatDistanceToNow(new Date(session.entryTime), { addSuffix: false })}
      </td>
      <td className="px-4 py-3">
        <span className="text-sm font-bold text-gray-900">
          ₹{liveFee.totalAmount?.toLocaleString('en-IN') || 0}
        </span>
        {liveFee.gracePeriodApplied && (
          <span className="ml-2 text-xs text-green-600 bg-green-50 px-1.5 py-0.5 rounded">Grace</span>
        )}
      </td>
      <td className="px-4 py-3">
        <span className={`px-2 py-0.5 rounded text-xs font-medium ${
          session.sessionStatus === 'OVERSTAY' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
        }`}>
          {session.sessionStatus}
        </span>
      </td>
      <td className="px-4 py-3 text-xs text-gray-400">
        {session.ocrConfidence ? `${session.ocrConfidence}%` : '—'}
      </td>
    </tr>
  );
};

export function ActiveSessionsPage() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const queryClient = useQueryClient();

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['active-sessions', page, search],
    queryFn: () => api.get(`/sessions/active?page=${page}&limit=20&search=${search}`).then(r => r.data.data),
    refetchInterval: 15000,
  });

  useSocketEvent('session:started', () => { refetch(); queryClient.invalidateQueries(['active-sessions']); });
  useSocketEvent('session:completed', () => { refetch(); queryClient.invalidateQueries(['active-sessions']); });

  const sessions = data?.sessions || [];

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Active Sessions</h1>
          <p className="text-gray-500 text-sm">Currently parked vehicles — {data?.total || 0} active</p>
        </div>
        <button onClick={() => refetch()} className="btn-secondary flex items-center gap-2 text-sm">
          <RefreshCw size={14} />
          Refresh
        </button>
      </div>

      <div className="card p-4 flex items-center gap-3">
        <Search size={16} className="text-gray-400 flex-shrink-0" />
        <input
          className="input border-0 p-0 focus:ring-0 flex-1 text-sm"
          placeholder="Search by plate number..."
          value={search}
          onChange={e => { setSearch(e.target.value); setPage(1); }}
        />
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                {['Plate Number', 'Slot', 'Entry Time', 'Duration', 'Live Fee', 'Status', 'OCR Confidence'].map(h => (
                  <th key={h} className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 7 }).map((_, j) => (
                      <td key={j} className="px-4 py-3"><div className="h-4 bg-gray-200 animate-pulse rounded w-16" /></td>
                    ))}
                  </tr>
                ))
              ) : sessions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-gray-400">
                    <Car size={32} className="mx-auto mb-2 opacity-30" />
                    No active sessions
                  </td>
                </tr>
              ) : (
                sessions.map(s => <ActiveSessionRow key={s.sessionId} session={s} />)
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {data?.total > 20 && (
          <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-between text-sm">
            <span className="text-gray-500">{data.total} total sessions</span>
            <div className="flex gap-2">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="btn-secondary px-3 py-1">Prev</button>
              <span className="px-3 py-1 text-gray-700">Page {page}</span>
              <button onClick={() => setPage(p => p + 1)} disabled={sessions.length < 20} className="btn-secondary px-3 py-1">Next</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default ActiveSessionsPage;
