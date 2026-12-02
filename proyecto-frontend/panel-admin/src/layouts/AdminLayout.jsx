import { Outlet, NavLink, useNavigate, useLocation, Link } from 'react-router-dom'
import {
  LayoutDashboard, ShoppingBag, Package, Truck, Archive, Users,
  LogOut, CakeSlice, Menu, X, ChevronRight, Sun, Moon,
  Calendar, Clock, ChevronDown, Sparkles, ExternalLink, ChefHat, Store
} from 'lucide-react'
import { useState, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuthStore } from '../store/useAuthStore'
import { useThemeStore } from '../store/useThemeStore'
import api from '../lib/api'
import toast from 'react-hot-toast'

const NAV_GROUPS = [
  {
    label: 'TALLER & VENTAS',
    items: [
      { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/pedidos', label: 'Pedidos & Horno', icon: ShoppingBag, hasBadge: true },
    ],
  },
  {
    label: 'VITRINA & INGREDIENTES',
    items: [
      { to: '/productos', label: 'Catálogo de Pasteles', icon: Package },
      { to: '/inventario', label: 'Stock & Porciones', icon: Archive },
    ],
  },
  {
    label: 'LOGÍSTICA & DESPACHO',
    items: [
      { to: '/delivery', label: 'Delivery & Rutas', icon: Truck },
    ],
  },
  {
    label: 'COMUNIDAD',
    items: [
      { to: '/clientes', label: 'Clientes Frecuentes', icon: Users },
    ],
  },
]

const STORE_URL = import.meta.env.VITE_STORE_URL || 'http://localhost:5173'

const ALL_ITEMS = NAV_GROUPS.flatMap((g) => g.items)

function TopBar({ user, dark, toggle, onLogout, pendingCount }) {
  const location = useLocation()
  const [now, setNow] = useState(new Date())
  const [userMenuOpen, setUserMenuOpen] = useState(false)

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(t)
  }, [])

  const currentPage = ALL_ITEMS.find((item) =>
    item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)
  )

  const dateStr = now.toLocaleDateString('es-PE', { weekday: 'short', day: 'numeric', month: 'short' })
  const timeStr = now.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', second: '2-digit' })

  const barBg = dark ? 'bg-[#1a1222] border-gray-800' : 'bg-white/95 border-[#f0e4d8]'
  const txt = dark ? 'text-white' : 'text-gray-900'
  const sub = dark ? 'text-gray-400' : 'text-gray-500'
  const pillBg = dark ? 'bg-[#261933] border-gray-700/60' : 'bg-[#fdf8f3] border-[#ebdccb]'

  return (
    <header className={`${barBg} backdrop-blur-md border-b px-6 py-4 flex items-center justify-between gap-4 shrink-0 shadow-2xs z-30 min-h-[80px]`}>
      {/* Breadcrumb con toque pastelero */}
      <div className="flex items-center gap-2 flex-1 min-w-0">
        <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-amber-400 to-rose-400 flex items-center justify-center text-gray-950 shadow-xs shrink-0">
          <CakeSlice size={15} />
        </div>
        <span className={`text-xs font-semibold ${sub} hidden sm:inline`}>Atelier Dulce Gusto</span>
        {currentPage && (
          <>
            <ChevronRight size={13} className={sub} />
            <span className={`text-xs sm:text-sm font-bold ${txt}`}>{currentPage.label}</span>
          </>
        )}
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        {/* Acceso a la tienda pública */}
        <a
          href={STORE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="hidden md:inline-flex items-center gap-1.5 text-xs font-bold text-brand-600 hover:text-brand-700 bg-brand-50 hover:bg-brand-100 border border-brand-200/80 px-3 py-1.5 rounded-xl transition-all shadow-2xs"
          title="Abrir la tienda online en una nueva pestaña"
        >
          <Store size={14} />
          <span>Ver Tienda</span>
          <ExternalLink size={12} className="opacity-70" />
        </a>

        {/* Modo claro / oscuro */}
        <button
          onClick={toggle}
          title={dark ? 'Modo claro' : 'Modo oscuro'}
          className={`w-9 h-9 rounded-xl border ${pillBg} flex items-center justify-center transition-all hover:scale-105 active:scale-95`}
        >
          {dark
            ? <Sun size={15} className="text-amber-400" />
            : <Moon size={15} className="text-gray-600" />}
        </button>

        {/* Hora y fecha de cocina */}
        <div className={`hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-xl border ${pillBg} text-xs font-medium ${sub}`}>
          <div className="flex items-center gap-1">
            <Calendar size={13} className="text-brand-500 shrink-0" />
            <span className="capitalize">{dateStr}</span>
          </div>
          <span className="text-gray-300">|</span>
          <div className="flex items-center gap-1 font-mono">
            <Clock size={13} className="text-amber-500 shrink-0" />
            <span>{timeStr}</span>
          </div>
        </div>

        {/* Perfil del Administrador */}
        <div className="relative">
          <button
            onClick={() => setUserMenuOpen((o) => !o)}
            className={`flex items-center gap-2.5 px-3 py-1.5 rounded-xl border ${pillBg} transition-all hover:border-brand-400`}
          >
            <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-brand-600 to-purple-800 flex items-center justify-center text-white text-xs font-black shadow-xs shrink-0">
              {user?.name?.[0] || 'A'}
            </div>
            <div className="text-left hidden sm:block">
              <p className={`text-xs font-bold ${txt} leading-tight truncate max-w-[110px]`}>{user?.name || 'Chef Admin'}</p>
              <p className="text-[10px] text-amber-600 dark:text-amber-400 font-semibold leading-tight">Pastelero Jefe</p>
            </div>
            <ChevronDown size={13} className={sub} />
          </button>

          {userMenuOpen && (
            <div className={`absolute right-0 top-full mt-2 w-48 ${dark ? 'bg-[#22162e] border-gray-800' : 'bg-white border-[#f0e4d8]'} border rounded-2xl shadow-xl z-50 overflow-hidden animate-in fade-in duration-150`}>
              <div className={`px-4 py-3 border-b ${dark ? 'border-gray-800 bg-[#1b1125]' : 'border-gray-100 bg-[#fdf9f5]'}`}>
                <p className={`text-xs font-bold ${txt} truncate`}>{user?.name}</p>
                <p className={`text-[11px] ${sub} truncate`}>{user?.email}</p>
                <span className="inline-block mt-1 text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-brand-100 text-brand-800 border border-brand-200">
                  Administrador
                </span>
              </div>

              <div className="p-1">
                <a
                  href={STORE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-xl transition-colors ${dark ? 'text-gray-300 hover:bg-gray-800' : 'text-gray-700 hover:bg-gray-50'}`}
                >
                  <Store size={14} className="text-brand-500" />
                  <span>Tienda Pública</span>
                </a>

                <button
                  onClick={() => { setUserMenuOpen(false); onLogout() }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-xl transition-colors"
                >
                  <LogOut size={14} />
                  <span>Cerrar sesión</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

export default function AdminLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const { user, logout } = useAuthStore()
  const { theme, toggle } = useThemeStore()
  const navigate = useNavigate()
  const dark = theme === 'dark'

  // Consulta para el contador de pedidos pendientes
  const { data: dashboardData } = useQuery({
    queryKey: ['admin-stats-badge'],
    queryFn: () => api.get('/admin/dashboard').then((r) => r.data),
    refetchInterval: 15000, // cada 15 segundos
  })

  const pendingOrders = dashboardData?.pending_orders || 0

  const handleLogout = async () => {
    await logout()
    toast.success('Sesión cerrada correctamente')
    navigate('/login')
  }

  return (
    <div className={`flex h-screen overflow-hidden ${dark ? 'dark bg-[#120a17]' : 'bg-[#fbf7f4]'}`}>
      {/* ── SIDEBAR ELEGANTE Y PASTELERO (Gourmet Atelier) ── */}
      <aside className={`${collapsed ? 'w-20' : 'w-64'} bg-[#1b1022] border-r border-[#2d1b38] flex flex-col transition-all duration-300 shrink-0 z-40 select-none shadow-2xl`}>
        {/* Cabecera del Sidebar con Logo con espacio superior generoso */}
        <div className="flex items-center gap-3.5 px-5 pt-8 pb-5 border-b border-[#2d1b38] min-h-[80px]">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-400 via-pink-500 to-brand-500 flex items-center justify-center text-gray-950 shadow-md shrink-0">
            <CakeSlice size={20} className="text-gray-950" />
          </div>

          {!collapsed && (
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-white text-base font-black tracking-tight leading-none">Dulce Gusto</span>
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" title="Cocina conectada" />
              </div>
              <span className="text-[10px] text-amber-300/80 font-bold uppercase tracking-widest block mt-1">
                Pastelería Atelier
              </span>
            </div>
          )}

          <button
            onClick={() => setCollapsed(!collapsed)}
            className="ml-auto text-gray-400 hover:text-white p-1.5 rounded-lg hover:bg-white/5 transition-colors shrink-0"
            title={collapsed ? 'Expandir menú' : 'Colapsar menú'}
          >
            {collapsed ? <Menu size={18} /> : <X size={18} />}
          </button>
        </div>

        {/* Navegación por Grupos (Módulos con mayor separación visual) */}
        <nav className="flex-1 py-6 px-3.5 space-y-7 overflow-y-auto custom-scrollbar">
          {NAV_GROUPS.map((group, idx) => (
            <div key={group.label} className={`space-y-1.5 ${idx > 0 ? 'pt-4 border-t border-[#2d1b38]/60' : ''}`}>
              {!collapsed && (
                <p className="px-3 text-[10px] font-black tracking-wider text-[#a882b8] uppercase mb-2">
                  {group.label}
                </p>
              )}
              {group.items.map(({ to, label, icon: Icon, end, hasBadge }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all group relative ${
                      isActive
                        ? 'bg-gradient-to-r from-brand-600 to-purple-700 text-white shadow-md shadow-brand-900/40 font-bold'
                        : 'text-gray-300 hover:bg-white/5 hover:text-white'
                    }`
                  }
                >
                  <Icon size={18} className="shrink-0 text-amber-300/90 group-hover:scale-110 transition-transform" />
                  {!collapsed && <span className="truncate">{label}</span>}

                  {/* Badge de pedidos pendientes */}
                  {hasBadge && pendingOrders > 0 && !collapsed && (
                    <span className="ml-auto bg-amber-400 text-gray-950 text-[10px] font-extrabold px-2 py-0.5 rounded-full shadow-xs animate-bounce">
                      {pendingOrders}
                    </span>
                  )}

                  {!collapsed && (
                    <ChevronRight size={13} className="ml-auto opacity-0 group-hover:opacity-60 transition-opacity" />
                  )}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        {/* Tarjeta inferior del Chef / Administrador */}
        {!collapsed && (
          <div className="p-3 m-3 rounded-2xl bg-[#261730] border border-[#3b244a] flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-400 to-brand-500 flex items-center justify-center text-gray-950 font-black shrink-0 text-sm shadow-sm">
              <ChefHat size={18} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-white text-xs font-bold truncate">Horno & Taller</p>
              <p className="text-emerald-400 text-[10px] font-medium flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span>En producción</span>
              </p>
            </div>
          </div>
        )}
      </aside>

      {/* ── CONTENIDO PRINCIPAL Y HEADER ── */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <TopBar
          user={user}
          dark={dark}
          toggle={toggle}
          onLogout={handleLogout}
          pendingCount={pendingOrders}
        />
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
