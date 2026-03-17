// ============================================================
// ANALYTICS PAGE
// ============================================================
import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell
} from 'recharts';
import api from '../services/api';

export function AnalyticsPage() {
  const [period, setPeriod] = useState('daily');
  const [days, setDays] = useState(30);

  const { data: dailyData } = useQuery({
    queryKey: ['analytics-daily', days],
    queryFn: () => api.get(`/analytics/daily?days=${days}`).then(r => r.data.data),
  });

  const { data: monthlyData } = useQuery({
    queryKey: ['analytics-monthly'],
    queryFn: () => api.get('/analytics/monthly').then(r => r.data.data),
  });

  const { data: peakData } = useQuery({
    queryKey: ['peak-hours'],
    queryFn: () => api.get('/analytics/peak-hours').then(r => r.data.data),
  });

  const chartData = (period === 'daily' ? dailyData : monthlyData)?.map(d => ({
    label: period === 'daily'
      ? `${d._id.day}/${d._id.month}`
      : `${d._id.month}/${d._id.year}`,
    revenue: Math.round(d.revenue || 0),
    sessions: d.sessions || 0,
    avgDuration: Math.round((d.avgDuration || 0) / 60 * 10) / 10,
  })) || [];

  const peakChartData = peakData?.map(d => ({
    hour: `${d._id.hour}:00`,
    sessions: d.sessions,
  })) || [];

  const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
        <div className="flex gap-2">
          {['daily', 'monthly'].map(p => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-3 py-1.5 text-sm rounded-lg font-medium transition-colors ${
                period === p ? 'bg-blue-600 text-white' : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue trend */}
        <div className="card p-6">
          <h3 className="font-semibold text-gray-900 mb-4">Revenue Trend</h3>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="label" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} tickFormatter={v => `₹${v}`} />
              <Tooltip formatter={(v, name) => name === 'revenue' ? `₹${v}` : v} />
              <Legend />
              <Line type="monotone" dataKey="revenue" stroke="#3B82F6" strokeWidth={2} dot={false} name="Revenue (₹)" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Session volume */}
        <div className="card p-6">
          <h3 className="font-semibold text-gray-900 mb-4">Session Volume</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="label" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip />
              <Bar dataKey="sessions" fill="#10B981" radius={[3, 3, 0, 0]} name="Sessions" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Peak hours */}
        <div className="card p-6 lg:col-span-2">
          <h3 className="font-semibold text-gray-900 mb-4">Peak Hour Distribution (Last 7 Days)</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={peakChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="hour" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip />
              <Bar dataKey="sessions" fill="#8B5CF6" radius={[3, 3, 0, 0]} name="Sessions" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Avg duration */}
        <div className="card p-6 lg:col-span-2">
          <h3 className="font-semibold text-gray-900 mb-4">Average Session Duration (hours)</h3>
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="label" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip formatter={v => [`${v} hrs`, 'Avg Duration']} />
              <Line type="monotone" dataKey="avgDuration" stroke="#F59E0B" strokeWidth={2} dot={false} name="Avg Duration (hrs)" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// MANUAL OVERRIDE PAGE
// ============================================================
import toast from 'react-hot-toast';

export function ManualOverridePage() {
  const [slotId, setSlotId] = useState('');
  const [status, setStatus] = useState('AVAILABLE');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);

  const handleOverride = async (e) => {
    e.preventDefault();
    if (!slotId.trim()) {
      toast.error('Slot ID is required');
      return;
    }

    setLoading(true);
    try {
      await api.put('/parking/manual-override', { slotId: slotId.trim().toUpperCase(), status, reason });
      toast.success(`Slot ${slotId} updated to ${status}`);
      setSlotId('');
      setReason('');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Override failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-1">Manual Override</h1>
      <p className="text-gray-500 text-sm mb-6">Force update a slot's status — requires Admin role.</p>

      <div className="card p-6">
        <form onSubmit={handleOverride} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Slot ID</label>
            <input
              className="input"
              placeholder="e.g. L1-A01"
              value={slotId}
              onChange={e => setSlotId(e.target.value)}
              required
            />
            <p className="text-xs text-gray-400 mt-1">Format: L{'{level}'}-{'{Row}{Number}'} e.g. L1-A01</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">New Status</label>
            <select className="input" value={status} onChange={e => setStatus(e.target.value)}>
              <option value="AVAILABLE">AVAILABLE — Mark as free</option>
              <option value="MAINTENANCE">MAINTENANCE — Take out of service</option>
            </select>
            <p className="text-xs text-amber-600 mt-1">⚠️ Only AVAILABLE and MAINTENANCE are allowed via override.</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Reason (optional)</label>
            <textarea
              className="input resize-none"
              rows={3}
              placeholder="E.g. Sensor malfunction, Emergency clearance..."
              value={reason}
              onChange={e => setReason(e.target.value)}
            />
          </div>

          <div className="flex gap-3">
            <button type="submit" disabled={loading} className="btn-primary">
              {loading ? 'Applying...' : 'Apply Override'}
            </button>
            <button type="button" onClick={() => { setSlotId(''); setReason(''); }} className="btn-secondary">
              Reset
            </button>
          </div>
        </form>
      </div>

      <div className="card p-4 mt-4 bg-amber-50 border-amber-200">
        <h3 className="text-sm font-semibold text-amber-800 mb-2">⚠️ Important Notes</h3>
        <ul className="text-sm text-amber-700 space-y-1 list-disc list-inside">
          <li>This action is logged with your admin ID</li>
          <li>Overriding an OCCUPIED slot will NOT close the active session</li>
          <li>Use this for physical maintenance only</li>
          <li>Real-time update is sent to all connected dashboards</li>
        </ul>
      </div>
    </div>
  );
}

// ============================================================
// DEVICES PAGE
// ============================================================
export function DevicesPage() {
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['devices'],
    queryFn: () => api.get('/admin/devices').then(r => r.data.data),
    refetchInterval: 30000,
  });

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">ESP32 Devices</h1>
          <p className="text-gray-500 text-sm">Gate controller devices and health status</p>
        </div>
        <button onClick={() => refetch()} className="btn-secondary text-sm">Refresh</button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="card p-5 space-y-3">
              {Array.from({ length: 4 }).map((_, j) => (
                <div key={j} className="h-4 bg-gray-200 animate-pulse rounded" />
              ))}
            </div>
          ))
        ) : (data || []).map(device => (
          <div key={device.deviceId} className="card p-5">
            <div className="flex items-start justify-between mb-3">
              <div>
                <p className="font-bold text-gray-900">{device.deviceId}</p>
                <p className="text-xs text-gray-500">{device.location}</p>
              </div>
              <div className={`flex items-center gap-1.5 text-xs px-2 py-1 rounded-full ${
                device.isOnline ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
              }`}>
                <span className={`w-1.5 h-1.5 rounded-full ${device.isOnline ? 'bg-green-500 animate-pulse' : 'bg-red-400'}`} />
                {device.isOnline ? 'Online' : 'Offline'}
              </div>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Type</span>
                <span className={`font-medium ${device.deviceType === 'ENTRY_GATE' ? 'text-green-700' : 'text-red-700'}`}>
                  {device.deviceType.replace('_', ' ')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Gate ID</span>
                <span className="font-mono text-xs">{device.gateId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Firmware</span>
                <span>{device.firmwareVersion || 'Unknown'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Total Scans</span>
                <span className="font-semibold">{device.totalScans?.toLocaleString() || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Last Heartbeat</span>
                <span className="text-xs text-gray-400">
                  {device.lastHeartbeat
                    ? new Date(device.lastHeartbeat).toLocaleTimeString('en-IN')
                    : 'Never'}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================
// PAYMENT STATUS PAGE (for Stripe redirect)
// ============================================================
export function PaymentStatusPage() {
  const { sessionId } = useParams();
  const [status, setStatus] = useState(null);

  useEffect(() => {
    const fetchStatus = async () => {
      const res = await api.get(`/payment/status/${sessionId}`);
      setStatus(res.data.data);
    };
    fetchStatus();
    const interval = setInterval(fetchStatus, 3000);
    return () => clearInterval(interval);
  }, [sessionId]);

  if (!status) return <div className="min-h-screen flex items-center justify-center">
    <div className="animate-spin w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full" />
  </div>;

  const isPaid = status.paymentStatus === 'PAID' || status.paymentStatus === 'WAIVED';

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="card p-8 max-w-sm w-full text-center">
        <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${
          isPaid ? 'bg-green-100' : 'bg-yellow-100'
        }`}>
          <span className="text-3xl">{isPaid ? '✅' : '⏳'}</span>
        </div>
        <h2 className="text-xl font-bold text-gray-900 mb-2">
          {isPaid ? 'Payment Successful!' : 'Processing Payment...'}
        </h2>
        <p className="text-gray-500 text-sm mb-4">Session: {sessionId}</p>
        {status.payment?.amount && (
          <p className="text-2xl font-bold text-gray-900 mb-4">₹{status.payment.amount.toLocaleString('en-IN')}</p>
        )}
        {isPaid && (
          <p className="text-green-600 text-sm">Your slot has been released. Safe journey! 🚗</p>
        )}
        {status.payment?.receiptUrl && (
          <a href={status.payment.receiptUrl} target="_blank" rel="noreferrer"
            className="btn-secondary mt-4 w-full block text-sm">
            View Receipt
          </a>
        )}
      </div>
    </div>
  );
}



export default AnalyticsPage;
