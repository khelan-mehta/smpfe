import React, { useState, useEffect } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Grid3X3, Car, History, BarChart3,
  Settings, Cpu, LogOut, Menu, X, Bell, ChevronRight,
  ParkingSquare
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { connectSocket } from '../../services/socket';
import toast from 'react-hot-toast';

const navItems = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/parking-grid', label: 'Parking Grid', icon: Grid3X3 },
  { path: '/active-sessions', label: 'Active Sessions', icon: Car },
  { path: '/session-history', label: 'Session History', icon: History },
  { path: '/analytics', label: 'Analytics', icon: BarChart3 },
  { path: '/manual-override', label: 'Manual Override', icon: Settings },
  { path: '/devices', label: 'ESP32 Devices', icon: Cpu },
];

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [alerts, setAlerts] = useState([]);
  const { admin, token, logout } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => {
    const socket = connectSocket(token);

    socket.on('alert', (alert) => {
      setAlerts(prev => [alert, ...prev].slice(0, 10));
      if (alert.severity === 'error') {
        toast.error(alert.message, { duration: 6000 });
      } else {
        toast(alert.message, { icon: '⚠️' });
      }
    });

    return () => {
      socket.off('alert');
    };
  }, [token]);

  const handleLogout = () => {
    logout();
    navigate('/login');
    toast.success('Logged out successfully');
  };

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Sidebar */}
      <aside
        className={`${sidebarOpen ? 'w-64' : 'w-16'} bg-slate-900 text-white flex flex-col transition-all duration-300 ease-in-out flex-shrink-0`}
      >
        {/* Logo */}
        <div className="flex items-center h-16 px-4 border-b border-slate-700">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center flex-shrink-0">
              <ParkingSquare size={18} className="text-white" />
            </div>
            {sidebarOpen && (
              <div>
                <div className="font-bold text-sm leading-tight">SmartPark</div>
                <div className="text-xs text-slate-400">Management System</div>
              </div>
            )}
          </div>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="ml-auto p-1 rounded hover:bg-slate-700 transition-colors"
          >
            {sidebarOpen ? <X size={16} /> : <Menu size={16} />}
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-4 overflow-y-auto">
          {navItems.map(({ path, label, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 mx-2 rounded-lg transition-all duration-150 text-sm font-medium group ${
                  isActive
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-300 hover:bg-slate-700 hover:text-white'
                }`
              }
            >
              <Icon size={18} className="flex-shrink-0" />
              {sidebarOpen && <span>{label}</span>}
              {sidebarOpen && (
                <ChevronRight size={14} className="ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
              )}
            </NavLink>
          ))}
        </nav>

        {/* User footer */}
        {sidebarOpen && (
          <div className="p-4 border-t border-slate-700">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-xs font-bold">
                {admin?.fullName?.charAt(0) || 'A'}
              </div>
              <div className="overflow-hidden">
                <div className="text-sm font-medium truncate">{admin?.fullName || 'Admin'}</div>
                <div className="text-xs text-slate-400 truncate">{admin?.role}</div>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-slate-300 hover:bg-slate-700 hover:text-white transition-colors text-sm"
            >
              <LogOut size={16} />
              Sign out
            </button>
          </div>
        )}
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="h-16 bg-white border-b border-gray-200 flex items-center px-6 gap-4 flex-shrink-0">
          <div className="flex-1" />
          <button className="relative p-2 rounded-lg hover:bg-gray-100 transition-colors">
            <Bell size={20} className="text-gray-600" />
            {alerts.length > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 rounded-full text-white text-xs flex items-center justify-center">
                {Math.min(alerts.length, 9)}
              </span>
            )}
          </button>
          <div className="text-sm text-gray-500">
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
