import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ZoomIn, ZoomOut, RefreshCw, Filter, Info } from 'lucide-react';
import api from '../services/api';
import { useSocketEvent } from '../services/socket';

// ──────────────────────────────────────────────
// SLOT COLORS
// ──────────────────────────────────────────────
const SLOT_COLORS = {
  AVAILABLE: { bg: '#DCFCE7', border: '#16A34A', text: '#15803D' },
  OCCUPIED: { bg: '#FEE2E2', border: '#DC2626', text: '#B91C1C' },
  RESERVED: { bg: '#FEF9C3', border: '#CA8A04', text: '#A16207' },
  MAINTENANCE: { bg: '#F3F4F6', border: '#9CA3AF', text: '#6B7280' },
  VIP: { bg: '#EDE9FE', border: '#7C3AED', text: '#6D28D9' },
};

const TYPE_ICONS = { VIP: '★', HANDICAPPED: '♿', EV_CHARGING: '⚡', OVERSIZED: '🚛' };

// ──────────────────────────────────────────────
// SLOT COMPONENT
// ──────────────────────────────────────────────
const ParkingSlot = ({ slot, zoom, onClick }) => {
  const isVIP = slot.slotType === 'VIP';
  const colorKey = isVIP && slot.status === 'AVAILABLE' ? 'VIP' : slot.status;
  const colors = SLOT_COLORS[colorKey] || SLOT_COLORS.AVAILABLE;
  const size = Math.max(28, 40 * zoom);
  const fontSize = Math.max(7, 9 * zoom);

  return (
    <g
      transform={`translate(${slot.coordinates.x * zoom}, ${slot.coordinates.y * zoom})`}
      onClick={() => onClick(slot)}
      style={{ cursor: 'pointer' }}
    >
      <rect
        width={size}
        height={size * 1.6}
        rx={3 * zoom}
        fill={colors.bg}
        stroke={colors.border}
        strokeWidth={1.5}
      />
      {/* Lane lines */}
      <line x1={0} y1={size * 0.3} x2={size} y2={size * 0.3} stroke={colors.border} strokeWidth={0.5} opacity={0.4} />

      {/* Slot ID */}
      <text
        x={size / 2}
        y={size * 0.22}
        textAnchor="middle"
        fill={colors.text}
        fontSize={fontSize}
        fontWeight="600"
        fontFamily="monospace"
      >
        {slot.slotId.split('-')[1]}
      </text>

      {/* Vehicle icon or type icon */}
      {slot.status === 'OCCUPIED' ? (
        <text x={size / 2} y={size} textAnchor="middle" fontSize={fontSize * 1.8}>🚗</text>
      ) : slot.status === 'RESERVED' ? (
        <text x={size / 2} y={size} textAnchor="middle" fontSize={fontSize * 1.8}>⏳</text>
      ) : TYPE_ICONS[slot.slotType] ? (
        <text x={size / 2} y={size} textAnchor="middle" fontSize={fontSize * 1.5}>
          {TYPE_ICONS[slot.slotType]}
        </text>
      ) : null}

      {/* Near entrance indicator */}
      {slot.nearEntrance && (
        <circle cx={size - 4 * zoom} cy={4 * zoom} r={3 * zoom} fill="#F59E0B" />
      )}
    </g>
  );
};

// ──────────────────────────────────────────────
// TOOLTIP
// ──────────────────────────────────────────────
const SlotTooltip = ({ slot, onClose }) => {
  if (!slot) return null;

  return (
    <div className="fixed bottom-6 right-6 bg-white rounded-xl shadow-2xl border border-gray-200 p-4 w-64 z-50">
      <div className="flex items-start justify-between mb-3">
        <h3 className="font-bold text-gray-900 text-lg">{slot.slotId}</h3>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-lg leading-none">×</button>
      </div>
      <div className="space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-gray-500">Status</span>
          <span className={`font-medium badge-${slot.status.toLowerCase()}`}>{slot.status}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">Type</span>
          <span className="font-medium">{slot.slotType}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">Level</span>
          <span className="font-medium">Level {slot.level}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">Row / Number</span>
          <span className="font-medium">{slot.row} / #{slot.number}</span>
        </div>
        {slot.vehiclePlate && (
          <div className="flex justify-between">
            <span className="text-gray-500">Vehicle</span>
            <span className="font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
              {slot.vehiclePlate}
            </span>
          </div>
        )}
        {slot.nearEntrance && (
          <div className="flex items-center gap-1 text-amber-600 text-xs mt-1">
            <span>⭐</span> Near entrance
          </div>
        )}
      </div>
    </div>
  );
};

// ──────────────────────────────────────────────
// MAIN PAGE
// ──────────────────────────────────────────────
export default function ParkingGridPage() {
  const [selectedLevel, setSelectedLevel] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [selectedSlot, setSelectedSlot] = useState(null);
  const queryClient = useQueryClient();

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['parking-grid'],
    queryFn: () => api.get('/parking/grid').then(r => r.data.data),
    refetchInterval: 10000,
  });

  // Real-time slot updates
  useSocketEvent('slot:updated', (update) => {
    queryClient.setQueryData(['parking-grid'], (old) => {
      if (!old) return old;
      return {
        ...old,
        slots: old.slots.map(s =>
          s.slotId === update.slotId
            ? { ...s, status: update.status, vehiclePlate: update.vehiclePlate }
            : s
        ),
      };
    });
  });

  const slots = data?.slots || [];
  const levels = data?.levels || [1];

  const levelSlots = slots.filter(s =>
    s.level === selectedLevel &&
    (filterStatus === 'ALL' || s.status === filterStatus)
  );

  // Statistics for current level
  const levelStats = slots.filter(s => s.level === selectedLevel);
  const statsMap = levelStats.reduce((acc, s) => {
    acc[s.status] = (acc[s.status] || 0) + 1;
    return acc;
  }, {});

  // SVG viewport calculation
  const maxX = Math.max(...levelSlots.map(s => s.coordinates.x)) + 80;
  const maxY = Math.max(...levelSlots.map(s => s.coordinates.y)) + 80;

  return (
    <div className="p-6 h-full flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Parking Grid</h1>
          <p className="text-gray-500 text-sm">Live 2D visualization — real-time updates via WebSocket</p>
        </div>
        <button onClick={() => refetch()} className="btn-secondary flex items-center gap-2 text-sm">
          <RefreshCw size={14} />
          Refresh
        </button>
      </div>

      {/* Controls Bar */}
      <div className="card p-4 flex flex-wrap items-center gap-4">
        {/* Level Selector */}
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-gray-700">Level:</span>
          <div className="flex gap-1">
            {levels.map(level => (
              <button
                key={level}
                onClick={() => setSelectedLevel(level)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  selectedLevel === level
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                L{level}
              </button>
            ))}
          </div>
        </div>

        <div className="w-px h-6 bg-gray-200" />

        {/* Status Filter */}
        <div className="flex items-center gap-2">
          <Filter size={14} className="text-gray-500" />
          {['ALL', 'AVAILABLE', 'OCCUPIED', 'RESERVED', 'MAINTENANCE'].map(status => (
            <button
              key={status}
              onClick={() => setFilterStatus(status)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                filterStatus === status
                  ? 'bg-blue-100 text-blue-700 border border-blue-200'
                  : 'text-gray-500 hover:bg-gray-100'
              }`}
            >
              {status === 'ALL' ? 'All' : status.charAt(0) + status.slice(1).toLowerCase()}
              {status !== 'ALL' && statsMap[status] !== undefined && (
                <span className="ml-1 font-bold">({statsMap[status] || 0})</span>
              )}
            </button>
          ))}
        </div>

        <div className="ml-auto flex items-center gap-2">
          {/* Zoom Controls */}
          <button
            onClick={() => setZoom(z => Math.max(0.5, z - 0.1))}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-600"
          >
            <ZoomOut size={16} />
          </button>
          <span className="text-xs text-gray-500 w-10 text-center">{Math.round(zoom * 100)}%</span>
          <button
            onClick={() => setZoom(z => Math.min(2, z + 0.1))}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-600"
          >
            <ZoomIn size={16} />
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-3">
        {Object.entries(SLOT_COLORS).map(([status, colors]) => (
          <div key={status} className="flex items-center gap-1.5 text-xs text-gray-600">
            <div className="w-4 h-4 rounded-sm border" style={{ background: colors.bg, borderColor: colors.border }} />
            {status.charAt(0) + status.slice(1).toLowerCase()}
          </div>
        ))}
        <div className="flex items-center gap-1.5 text-xs text-gray-600">
          <div className="w-3 h-3 rounded-full bg-amber-400" />
          Near Entrance
        </div>
      </div>

      {/* Grid Canvas */}
      <div className="card flex-1 overflow-auto p-4">
        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full" />
          </div>
        ) : (
          <>
            {/* Entrance/Exit markers */}
            <div className="flex gap-4 mb-3">
              <div className="flex items-center gap-1.5 text-xs bg-green-100 text-green-700 px-3 py-1 rounded-full">
                ▶ ENTRANCE
              </div>
              <div className="flex items-center gap-1.5 text-xs bg-red-100 text-red-700 px-3 py-1 rounded-full">
                ◀ EXIT
              </div>
            </div>

            <div className="overflow-auto">
              <svg
                width={maxX * zoom + 40}
                height={maxY * zoom + 40}
                className="cursor-grab active:cursor-grabbing"
              >
                {/* Drive lanes */}
                <rect x={0} y={0} width={maxX * zoom + 40} height={maxY * zoom + 40} fill="#F8FAFC" />

                {/* Slot groups by row */}
                {levelSlots.map(slot => (
                  <ParkingSlot
                    key={slot.slotId}
                    slot={slot}
                    zoom={zoom}
                    onClick={setSelectedSlot}
                  />
                ))}

                {levelSlots.length === 0 && (
                  <text x="50%" y="50%" textAnchor="middle" fill="#9CA3AF" fontSize="14">
                    No slots match the current filter
                  </text>
                )}
              </svg>
            </div>
          </>
        )}
      </div>

      {/* Level stats footer */}
      <div className="flex gap-4 text-sm">
        {Object.entries(statsMap).map(([status, count]) => (
          <div key={status} className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full"
              style={{ background: SLOT_COLORS[status]?.border || '#ccc' }} />
            <span className="text-gray-600">{count} {status.toLowerCase()}</span>
          </div>
        ))}
        <span className="text-gray-400 text-xs ml-auto">
          Auto-refreshes every 10s • Live updates via WebSocket
        </span>
      </div>

      {/* Slot Tooltip */}
      <SlotTooltip slot={selectedSlot} onClose={() => setSelectedSlot(null)} />
    </div>
  );
}
