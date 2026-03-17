import React, { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Car, TrendingUp, MapPin, Clock, Users, AlertTriangle, Activity, Zap } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import api from '../services/api';
import { useSocketEvent } from '../services/socket';

const KPICard = ({ title, value, subtitle, icon: Icon, color, loading }) => (
  <div className="card p-6">
    <div className="flex items-start justify-between">
      <div>
        <p className="text-sm text-gray-500 font-medium">{title}</p>
        <div className="mt-1">
          {loading ? (
            <div className="h-8 w-24 bg-gray-200 animate-pulse rounded" />
          ) : (
            <p className="text-2xl font-bold text-gray-900">{value}</p>
          )}
        </div>
        {subtitle && <p className="text-xs text-gray-400 mt-1">{subtitle}</p>}
      </div>
      <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${color}`}>
        <Icon size={20} className="text-white" />
      </div>
    </div>
  </div>
);

export default function DashboardPage() {
  const { data: analytics, isLoading, refetch } = useQuery({
    queryKey: ['admin-analytics'],
    queryFn: () => api.get('/admin/analytics').then(r => r.data.data),
    refetchInterval: 30000,
  });

  const { data: dailyData } = useQuery({
    queryKey: ['analytics-daily', 7],
    queryFn: () => api.get('/analytics/daily?days=7').then(r => r.data.data),
    refetchInterval: 60000,
  });

  const { data: peakHours } = useQuery({
    queryKey: ['peak-hours'],
    queryFn: () => api.get('/analytics/peak-hours').then(r => r.data.data),
    refetchInterval: 60000,
  });

  useSocketEvent('occupancy:updated', () => refetch());
  useSocketEvent('session:started', () => refetch());

  const occupancy = analytics?.occupancy;
  const occupancyRate = occupancy?.occupancyRate || 0;

  const chartData = dailyData?.map(d => ({
    date: `${d._id.day}/${d._id.month}`,
    revenue: Math.round(d.revenue),
    sessions: d.sessions,
  })) || [];

  const peakData = peakHours?.map(d => ({
    hour: `${d._id.hour}:00`,
    sessions: d.sessions,
  })) || [];

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500 text-sm mt-0.5">Real-time overview of your parking facility</p>
        </div>
        <div className="flex items-center gap-2 text-sm text-green-600 bg-green-50 px-3 py-1.5 rounded-full">
          <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
          Live
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="Today's Sessions"
          value={analytics?.todaySessions ?? '—'}
          subtitle="Vehicles entered today"
          icon={Car}
          color="bg-blue-500"
          loading={isLoading}
        />
        <KPICard
          title="Today's Revenue"
          value={analytics ? `₹${analytics.todayRevenue?.toLocaleString('en-IN')}` : '—'}
          subtitle="Collected today"
          icon={TrendingUp}
          color="bg-green-500"
          loading={isLoading}
        />
        <KPICard
          title="Occupancy Rate"
          value={`${occupancyRate}%`}
          subtitle={`${occupancy?.occupied || 0} / ${occupancy?.totalSlots || 0} slots`}
          icon={MapPin}
          color={occupancyRate > 80 ? 'bg-red-500' : occupancyRate > 60 ? 'bg-orange-500' : 'bg-teal-500'}
          loading={isLoading}
        />
        <KPICard
          title="Avg. Duration"
          value={analytics ? `${Math.round((analytics.avgDurationMinutes || 0) / 60 * 10) / 10}h` : '—'}
          subtitle="Per session (30-day avg)"
          icon={Clock}
          color="bg-purple-500"
          loading={isLoading}
        />
      </div>

      {/* Secondary Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card p-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-medium text-gray-700">Slot Status Breakdown</p>
            <Activity size={16} className="text-gray-400" />
          </div>
          <div className="space-y-2">
            {[
              { label: 'Available', count: occupancy?.available || 0, color: 'bg-green-500', badge: 'badge-available' },
              { label: 'Occupied', count: occupancy?.occupied || 0, color: 'bg-red-500', badge: 'badge-occupied' },
              { label: 'Reserved', count: occupancy?.reserved || 0, color: 'bg-yellow-500', badge: 'badge-reserved' },
              { label: 'Maintenance', count: occupancy?.maintenance || 0, color: 'bg-gray-400', badge: 'badge-maintenance' },
            ].map(({ label, count, color, badge }) => (
              <div key={label} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className={`w-2.5 h-2.5 rounded-full ${color}`} />
                  <span className="text-sm text-gray-600">{label}</span>
                </div>
                <span className="text-sm font-semibold text-gray-900">{count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-4">
          <p className="text-sm font-medium text-gray-700 mb-3">Monthly Revenue</p>
          <p className="text-3xl font-bold text-gray-900">
            ₹{analytics?.monthRevenue?.toLocaleString('en-IN') ?? '0'}
          </p>
          <p className="text-xs text-gray-400 mt-1">Last 30 days</p>
          <div className="mt-3 flex items-center gap-1 text-green-600 text-sm">
            <TrendingUp size={14} />
            <span>Monthly sessions: {analytics?.monthSessions ?? 0}</span>
          </div>
        </div>

        <div className="card p-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-medium text-gray-700">Occupancy Gauge</p>
            <Zap size={16} className="text-gray-400" />
          </div>
          <div className="relative pt-1">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-gray-500">0%</span>
              <span className="text-lg font-bold text-gray-900">{occupancyRate}%</span>
              <span className="text-xs text-gray-500">100%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-4">
              <div
                className={`h-4 rounded-full transition-all duration-500 ${
                  occupancyRate > 80 ? 'bg-red-500' : occupancyRate > 60 ? 'bg-orange-400' : 'bg-green-500'
                }`}
                style={{ width: `${occupancyRate}%` }}
              />
            </div>
            <p className="text-xs text-gray-400 mt-2 text-center">
              {occupancyRate > 80 ? '🔴 Near Full' : occupancyRate > 60 ? '🟡 Moderately Full' : '🟢 Available'}
            </p>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue Chart */}
        <div className="card p-6">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">Revenue — Last 7 Days</h3>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `₹${v}`} />
              <Tooltip formatter={(v) => [`₹${v}`, 'Revenue']} />
              <Area type="monotone" dataKey="revenue" stroke="#3B82F6" strokeWidth={2} fill="url(#revenueGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Peak Hours Chart */}
        <div className="card p-6">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">Peak Hours (Last 7 Days)</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={peakData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="hour" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="sessions" fill="#6366F1" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
