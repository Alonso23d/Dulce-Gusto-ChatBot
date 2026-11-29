import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import {
  TrendingUp, ShoppingBag, Clock, Truck, AlertTriangle, DollarSign,
  Cake, CakeSlice, Sparkles, ChefHat, CheckCircle2, ChevronRight,
  Eye, ArrowUpRight, Flame, Store
} from 'lucide-react'
import api from '../../lib/api'
import { useThemeStore } from '../../store/useThemeStore'

const STATUS_CONFIG = {
  pending:   { label: 'En revisión',     badge: 'bg-amber-100 text-amber-900 border-amber-300' },
  confirmed: { label: 'Confirmado',      badge: 'bg-blue-100 text-blue-900 border-blue-300' },
  preparing: { label: 'En preparación',  badge: 'bg-orange-100 text-orange-900 border-orange-300' },
  ready:     { label: 'Listo',           badge: 'bg-purple-100 text-purple-900 border-purple-300' },
  on_way:    { label: 'En camino',       badge: 'bg-indigo-100 text-indigo-900 border-indigo-300' },
  delivered: { label: 'Entregado',       badge: 'bg-emerald-100 text-emerald-900 border-emerald-300' },
  cancelled: { label: 'Cancelado',       badge: 'bg-red-100 text-red-900 border-red-300' },
}

function WeekBarChart({ weekSales, dark }) {
  const DAYS = [
    { label: 'Lun', key: 2 }, { label: 'Mar', key: 3 }, { label: 'Mié', key: 4 },
    { label: 'Jue', key: 5 }, { label: 'Vie', key: 6 }, { label: 'Sáb', key: 7 }, { label: 'Dom', key: 1 },
  ]
  const vals = DAYS.map((d) => Number(weekSales?.[d.key] || 0))
  const max = Math.max(...vals, 1)
  const today = new Date().getDay()
  const todayIdx = today === 0 ? 6 : today - 1
  const MAX_PX = 100

  return (
    <div className="flex items-end gap-2 mt-4" style={{ height: MAX_PX + 32 }}>
      {DAYS.map((d, i) => {
        const val = vals[i]
        const barPx = val > 0 ? Math.max(Math.round((val / max) * MAX_PX), 16) : 6
        const isToday = i === todayIdx

        return (
          <div key={d.label} className="flex-1 flex flex-col items-center gap-1 group relative">
            {val > 0 && (
              <div
                className={`absolute text-[10px] font-bold px-2 py-0.5 rounded-lg ${
                  dark ? 'bg-gray-800 text-white border border-gray-700' : 'bg-gray-900 text-white'
                } opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-20 pointer-events-none shadow-md`}
                style={{ bottom: barPx + 24, left: '50%', transform: 'translateX(-50%)' }}
              >
                S/ {val.toFixed(2)}
              </div>
            )}
            <div className="flex-1 flex items-end w-full">
              <div
                className={`w-full rounded-t-xl transition-all duration-500 ${
                  val === 0
                    ? dark ? 'bg-gray-800' : 'bg-gray-100'
                    : isToday
                    ? 'bg-gradient-to-t from-brand-600 via-purple-500 to-amber-300 shadow-sm'
                    : 'bg-gradient-to-t from-brand-400 to-brand-300 hover:from-brand-500 hover:to-brand-400'
                }`}
                style={{ height: `${barPx}px` }}
              />
            </div>
            <span
              className={`text-[11px] mt-1 ${
                isToday
                  ? 'font-black text-brand-600 dark:text-brand-400'
                  : `font-medium ${dark ? 'text-gray-400' : 'text-gray-500'}`
              }`}
            >
              {d.label}
            </span>
          </div>
        )
      })}
    </div>
  )
}

function DonutChart({ data, dark }) {
  const entries = Object.entries(data || {}).filter(([, v]) => v > 0)
  const total = entries.reduce((s, [, v]) => s + Number(v), 0)

  if (total === 0) {
    return (
      <div className="h-44 flex items-center justify-center text-xs text-gray-400">
        Sin pedidos registrados
      </div>
    )
  }

  const COLORS = {
    pending: '#f59e0b',
    confirmed: '#3b82f6',
    preparing: '#f97316',
    ready: '#a855f7',
    on_way: '#6366f1',
    delivered: '#10b981',
    cancelled: '#ef4444',
  }

  let accumulated = 0
  const slices = entries.map(([status, count]) => {
    const fraction = count / total
    const strokeDasharray = `${fraction * 283} 283`
    const strokeDashoffset = -accumulated * 283
    accumulated += fraction
    return {
      status,
      count,
      color: COLORS[status] || '#a855f7',
      strokeDasharray,
      strokeDashoffset,
      percent: Math.round(fraction * 100),
    }
  })

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6 mt-2">
      <div className="relative w-36 h-36 shrink-0">
        <svg viewBox="0 0 100 100" className="w-full h-full transform -rotate-90">
          {slices.map((s, i) => (
            <circle
              key={i}
              cx="50"
              cy="50"
              r="45"
              fill="transparent"
              stroke={s.color}
              strokeWidth="10"
              strokeDasharray={s.strokeDasharray}
              strokeDashoffset={s.strokeDashoffset}
              strokeLinecap="round"
              className="transition-all duration-700"
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`text-2xl font-black ${dark ? 'text-white' : 'text-gray-900'}`}>{total}</span>
          <span className="text-[10px] text-gray-400 uppercase tracking-widest font-bold">Pedidos</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-2 flex-1 w-full">
        {slices.map((s) => (
          <div key={s.status} className="flex items-center gap-2 text-xs">
            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
            <span className={`truncate ${dark ? 'text-gray-300' : 'text-gray-600'}`}>
              {STATUS_CONFIG[s.status]?.label || s.status}
            </span>
            <span className="ml-auto font-bold text-gray-900 dark:text-gray-100">
              {s.count} ({s.percent}%)
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function DashboardPage() {
  const { theme } = useThemeStore()
  const dark = theme === 'dark'

  const { data: stats, isLoading } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: () => api.get('/admin/dashboard').then((r) => r.data),
    refetchInterval: 20000,
  })

  const cardCls = dark ? 'bg-[#1a1122] border-gray-800' : 'bg-white border-[#f0e4d8]'
  const txt = dark ? 'text-white' : 'text-gray-950'
  const sub = dark ? 'text-gray-400' : 'text-gray-500'

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <div className="h-44 rounded-3xl bg-gray-200 dark:bg-gray-800 animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-32 rounded-2xl bg-gray-200 dark:bg-gray-800 animate-pulse" />
          ))}
        </div>
      </div>
    )
  }

  const pending = stats?.pending_orders || 0
  const onWay = stats?.on_way_orders || 0
  const totalRevenue = Number(stats?.total_revenue || 0)
  const todayOrders = stats?.today_orders || 0

  return (
    <div className="p-5 sm:p-8 space-y-7 animate-in fade-in duration-200">
      {/* ── Banner Gourmet de Bienvenida al Chef ── */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#2a1336] via-[#3d1952] to-[#601c7d] text-white p-6 sm:p-8 shadow-xl">
        {/* Adorno visual de fondo */}
        <div className="absolute right-0 top-0 bottom-0 w-80 opacity-15 pointer-events-none bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-amber-300 via-pink-400 to-transparent" />
        <div className="absolute -bottom-8 -right-8 opacity-10 pointer-events-none text-white">
          <Cake size={190} strokeWidth={1} />
        </div>

        <div className="relative z-10 max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-2 bg-amber-400/20 text-amber-300 text-xs font-bold px-3 py-1 rounded-full border border-amber-400/30">
            <Sparkles size={13} className="text-amber-400" />
            <span>Taller de Pastelería Artesanal Activo</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center gap-2.5">
            <span>¡Buen día, Chef Administrador!</span>
            <ChefHat size={26} className="text-amber-300 shrink-0 inline-block" />
          </h1>

          <p className="text-purple-100 text-xs sm:text-sm leading-relaxed">
            Tienes <strong className="text-amber-300 underline underline-offset-4">{pending} pedidos en cola</strong> de
            revisión y horneado hoy. El total de ventas registradas asciende a{' '}
            <strong className="text-emerald-300 font-extrabold">S/ {totalRevenue.toFixed(2)}</strong>.
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/pedidos"
              className="inline-flex items-center gap-2 bg-white text-gray-950 font-bold text-xs px-4 py-2.5 rounded-xl hover:bg-amber-100 transition-all shadow-md active:scale-95"
            >
              <ShoppingBag size={14} className="text-brand-600" />
              <span>Ver Pedidos Pendientes ({pending})</span>
            </Link>

            <Link
              to="/productos"
              className="inline-flex items-center gap-2 bg-purple-900/60 hover:bg-purple-900 text-purple-200 font-semibold text-xs px-4 py-2.5 rounded-xl border border-purple-700/60 transition-all"
            >
              <Cake size={14} />
              <span>Gestionar Catálogo</span>
            </Link>
          </div>
        </div>
      </div>

      {/* ── 4 Tarjetas Métricas KPI (Estilo Pastelería Fina) ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Ingresos Totales */}
        <div className={`card p-5 border rounded-2xl ${cardCls} shadow-xs flex flex-col justify-between`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold uppercase tracking-wider ${sub}`}>Ingresos Totales</span>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shadow-2xs">
              <DollarSign size={20} />
            </div>
          </div>
          <div className="mt-3">
            <div className={`text-2xl sm:text-3xl font-black ${txt}`}>
              S/ {totalRevenue.toFixed(2)}
            </div>
            <p className="text-[11px] text-emerald-600 font-semibold mt-1 flex items-center gap-1">
              <TrendingUp size={12} />
              <span>Recaudación acumulada</span>
            </p>
          </div>
        </div>

        {/* KPI 2: Pedidos Pendientes */}
        <div className={`card p-5 border rounded-2xl ${cardCls} shadow-xs flex flex-col justify-between relative overflow-hidden`}>
          {pending > 0 && (
            <div className="absolute top-0 right-0 w-2 h-full bg-amber-400 animate-pulse" />
          )}
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold uppercase tracking-wider ${sub}`}>Por Validar / Hornear</span>
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shadow-2xs">
              <Flame size={20} />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-black text-amber-600">
              {pending}
            </div>
            <div className="text-[11px] font-semibold mt-1 flex items-center gap-1.5">
              {pending > 0 ? (
                <span className="text-amber-700 dark:text-amber-400 flex items-center gap-1">
                  <AlertTriangle size={12} className="shrink-0 text-amber-600" />
                  <span>Requieren atención</span>
                </span>
              ) : (
                <span className="text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 size={12} className="shrink-0 text-emerald-600" />
                  <span>Al día</span>
                </span>
              )}
            </div>
          </div>
        </div>

        {/* KPI 3: Despachos / En Camino */}
        <div className={`card p-5 border rounded-2xl ${cardCls} shadow-xs flex flex-col justify-between`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold uppercase tracking-wider ${sub}`}>En Reparto</span>
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shadow-2xs">
              <Truck size={20} />
            </div>
          </div>
          <div className="mt-3">
            <div className={`text-2xl sm:text-3xl font-black ${txt}`}>
              {onWay}
            </div>
            <p className="text-[11px] text-indigo-600 font-semibold mt-1">
              {onWay > 0 ? 'Motorizados en ruta' : 'Sin envíos pendientes'}
            </p>
          </div>
        </div>

        {/* KPI 4: Pedidos del Día */}
        <div className={`card p-5 border rounded-2xl ${cardCls} shadow-xs flex flex-col justify-between`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold uppercase tracking-wider ${sub}`}>Pedidos Hoy</span>
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-brand-600 flex items-center justify-center shadow-2xs">
              <CakeSlice size={20} />
            </div>
          </div>
          <div className="mt-3">
            <div className={`text-2xl sm:text-3xl font-black ${txt}`}>
              {todayOrders}
            </div>
            <p className="text-[11px] text-purple-600 font-semibold mt-1">
              Órdenes creadas hoy
            </p>
          </div>
        </div>
      </div>

      {/* ── Sección de Gráficos (Ventas Semanales & Estados) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Gráfico 1: Ventas por día de la semana */}
        <div className={`card p-6 border rounded-3xl ${cardCls} shadow-sm`}>
          <div className="flex items-center justify-between">
            <div>
              <h3 className={`font-bold text-sm ${txt}`}>Ventas de la Semana</h3>
              <p className={`text-xs ${sub}`}>Rendimiento de lunes a domingo</p>
            </div>
            <span className="text-xs font-bold px-2.5 py-1 rounded-xl bg-brand-50 text-brand-700">
              En tiempo real
            </span>
          </div>

          <WeekBarChart weekSales={stats?.week_sales} dark={dark} />
        </div>

        {/* Gráfico 2: Estados de las órdenes */}
        <div className={`card p-6 border rounded-3xl ${cardCls} shadow-sm`}>
          <div className="flex items-center justify-between">
            <div>
              <h3 className={`font-bold text-sm ${txt}`}>Distribución de Pedidos</h3>
              <p className={`text-xs ${sub}`}>Estado actual de las órdenes en taller</p>
            </div>
            <Link to="/pedidos" className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1">
              <span>Ver todos</span>
              <ChevronRight size={13} />
            </Link>
          </div>

          <DonutChart data={stats?.orders_by_status} dark={dark} />
        </div>
      </div>

      {/* ── Sección Inferior en 2 Columnas: Pedidos Recientes & Top Pasteles ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Columna Izquierda (2 spans): Últimos pedidos */}
        <div className={`lg:col-span-2 card p-6 border rounded-3xl ${cardCls} shadow-sm space-y-4`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShoppingBag size={18} className="text-brand-600" />
              <h3 className={`font-bold text-base ${txt}`}>Últimos Pedidos del Horno</h3>
            </div>
            <Link to="/pedidos" className="btn-secondary text-xs py-1.5 px-3">
              Gestionar todos
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className={`border-b ${dark ? 'border-gray-800 text-gray-400' : 'border-gray-100 text-gray-500'} font-bold`}>
                  <th className="py-2.5 px-2">Código</th>
                  <th className="py-2.5 px-2">Cliente</th>
                  <th className="py-2.5 px-2">Distrito</th>
                  <th className="py-2.5 px-2">Total</th>
                  <th className="py-2.5 px-2">Estado</th>
                  <th className="py-2.5 px-2 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {(stats?.recent_orders || []).slice(0, 6).map((order) => {
                  const cfg = STATUS_CONFIG[order.status] || STATUS_CONFIG.pending
                  return (
                    <tr key={order.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/40 transition-colors">
                      <td className="py-3 px-2 font-mono font-bold text-gray-900 dark:text-gray-100">
                        {order.order_number}
                      </td>
                      <td className="py-3 px-2">
                        <p className="font-semibold text-gray-900 dark:text-gray-200">{order.customer_name}</p>
                        <p className="text-[10px] text-gray-400">{order.customer_phone}</p>
                      </td>
                      <td className="py-3 px-2 text-gray-600 dark:text-gray-400">
                        {order.district}
                      </td>
                      <td className="py-3 px-2 font-black text-emerald-700 dark:text-emerald-400">
                        S/ {Number(order.total).toFixed(2)}
                      </td>
                      <td className="py-3 px-2">
                        <span className={`inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${cfg.badge}`}>
                          {cfg.label}
                        </span>
                      </td>
                      <td className="py-3 px-2 text-right">
                        <Link
                          to="/pedidos"
                          className="text-xs font-bold text-brand-600 hover:text-brand-700 hover:underline"
                        >
                          Ver detalle
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Columna Derecha (1 span): Top 5 Pasteles Más Vendidos */}
        <div className={`card p-6 border rounded-3xl ${cardCls} shadow-sm space-y-4`}>
          <div className="flex items-center gap-2">
            <CakeSlice size={18} className="text-amber-500" />
            <h3 className={`font-bold text-base ${txt}`}>Top Pasteles</h3>
          </div>

          <div className="space-y-3.5">
            {(stats?.top_products || []).slice(0, 5).map((prod, idx) => (
              <div key={idx} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 truncate max-w-[170px]">
                    <span className="w-5 h-5 rounded-md bg-amber-100 text-amber-900 font-extrabold flex items-center justify-center text-[10px] shrink-0">
                      #{idx + 1}
                    </span>
                    <span className={`font-bold truncate ${txt}`}>{prod.product_name}</span>
                  </div>
                  <span className="font-mono text-xs font-black text-brand-600">
                    S/ {Number(prod.revenue).toFixed(2)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-1.5 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-brand-500 to-amber-400 rounded-full"
                      style={{ width: `${Math.min(Number(prod.qty) * 20, 100)}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-gray-400 shrink-0">{prod.qty} und.</span>
                </div>
              </div>
            ))}
          </div>

          {/* Alertas de Stock Bajo */}
          {stats?.low_stock?.length > 0 && (
            <div className="pt-3 border-t border-gray-100 dark:border-gray-800">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-600 mb-2">
                <AlertTriangle size={14} />
                <span>Stock bajo en horno:</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {stats.low_stock.slice(0, 4).map((p) => (
                  <span
                    key={p.id}
                    className="text-[10px] font-semibold bg-red-50 text-red-800 border border-red-200 px-2 py-0.5 rounded-md"
                  >
                    {p.name}: {p.stock} porc.
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
