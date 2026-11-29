import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Package, Clock, CheckCircle, Truck, Search, Cake, ArrowRight,
  Calendar, MapPin, Copy, Check, ShoppingBag, ShieldCheck, Mail, LogIn
} from 'lucide-react'
import api from '../../lib/api'
import { useAuthStore } from '../../store/useAuthStore'
import toast from 'react-hot-toast'

const STATUS_BADGES = {
  pending: { label: 'En revisión', bg: 'bg-amber-50 text-amber-900 border-amber-200', icon: Clock },
  confirmed: { label: 'Confirmado', bg: 'bg-blue-50 text-blue-900 border-blue-200', icon: CheckCircle },
  preparing: { label: 'En preparación', bg: 'bg-orange-50 text-orange-900 border-orange-200', icon: Cake },
  ready: { label: 'Listo para envío', bg: 'bg-purple-50 text-purple-900 border-purple-200', icon: Package },
  on_way: { label: 'En camino', bg: 'bg-indigo-50 text-indigo-900 border-indigo-200', icon: Truck },
  delivered: { label: 'Entregado', bg: 'bg-emerald-50 text-emerald-900 border-emerald-200', icon: CheckCircle },
  cancelled: { label: 'Cancelado', bg: 'bg-red-50 text-red-900 border-red-200', icon: Package },
}

export default function MyOrdersPage() {
  const user = useAuthStore((s) => s.user)
  const navigate = useNavigate()

  const [emailInput, setEmailInput] = useState(user?.email || '')
  const [activeEmail, setActiveEmail] = useState(user?.email || '')
  const [filterTab, setFilterTab] = useState('all') // 'all', 'active', 'delivered'
  const [copiedId, setCopiedId] = useState(null)

  const { data: orders = [], isLoading, isFetching, refetch } = useQuery({
    queryKey: ['my-orders', activeEmail],
    queryFn: async () => {
      if (!activeEmail) return []
      const res = await api.get(`/orders/my-orders?email=${encodeURIComponent(activeEmail.trim())}`)
      return Array.isArray(res.data) ? res.data : [res.data]
    },
    enabled: !!activeEmail,
  })

  const handleCopy = (code) => {
    navigator.clipboard.writeText(code)
    setCopiedId(code)
    toast.success('¡Código copiado!')
    setTimeout(() => setCopiedId(null), 2000)
  }

  const handleSearchEmail = (e) => {
    e.preventDefault()
    if (!emailInput.trim()) return
    setActiveEmail(emailInput.trim())
  }

  // Filtrado de pestañas
  const filteredOrders = orders.filter((o) => {
    if (filterTab === 'active') {
      return ['pending', 'confirmed', 'preparing', 'ready', 'on_way'].includes(o.status)
    }
    if (filterTab === 'delivered') {
      return o.status === 'delivered'
    }
    return true
  })

  const formatDate = (dateString) => {
    if (!dateString) return ''
    try {
      const d = new Date(dateString)
      return d.toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' })
    } catch {
      return dateString
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8 animate-in fade-in duration-200">
      {/* ── Encabezado Principal ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-gray-200">
        <div>
          <div className="flex items-center gap-2 text-brand-600 text-xs font-extrabold uppercase tracking-widest mb-1">
            <Package size={15} />
            <span>Área de Clientes</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-950 tracking-tight">
            Mis Pedidos
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            Consulta el historial de tus pedidos y haz seguimiento en tiempo real.
          </p>
        </div>

        {/* Buscador de pedidos por correo (útil si no ha iniciado sesión) */}
        {!user && (
          <form onSubmit={handleSearchEmail} className="flex items-center gap-2 w-full md:w-auto">
            <div className="relative flex-1 md:w-72">
              <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="email"
                placeholder="Ingresa tu correo..."
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                className="input text-xs py-2 pl-9 pr-3"
                required
              />
            </div>
            <button type="submit" className="btn-primary text-xs py-2 px-4 shrink-0 shadow-sm">
              Buscar
            </button>
          </form>
        )}
      </div>

      {/* ── Si no ha iniciado sesión ni puesto correo ── */}
      {!activeEmail && !user && (
        <div className="card p-10 text-center max-w-md mx-auto space-y-4 my-8">
          <div className="w-16 h-16 bg-brand-50 rounded-2xl flex items-center justify-center mx-auto text-brand-600">
            <Package size={30} />
          </div>
          <h3 className="text-lg font-bold text-gray-900">Encuentra tus pedidos</h3>
          <p className="text-xs text-gray-500 leading-relaxed">
            Ingresa el correo con el que realizaste tus compras o inicia sesión en tu cuenta.
          </p>
          <div className="flex flex-col gap-2 pt-2">
            <form onSubmit={handleSearchEmail} className="flex gap-2">
              <input
                type="email"
                placeholder="tu-correo@ejemplo.com"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                className="input text-xs"
                required
              />
              <button type="submit" className="btn-primary text-xs px-4 shrink-0">
                Ver
              </button>
            </form>
            <div className="text-xs text-gray-400 my-1">— o también —</div>
            <Link to="/login?redirect=/mis-pedidos" className="btn-secondary text-xs justify-center gap-1.5">
              <LogIn size={14} /> Iniciar Sesión con mi cuenta
            </Link>
          </div>
        </div>
      )}

      {/* ── Contenido de Pedidos cuando hay un correo activo ── */}
      {activeEmail && (
        <div className="space-y-6">
          {/* Pestañas de Filtro (Todos / En camino / Entregados) */}
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-2 bg-gray-100 p-1 rounded-2xl">
              {[
                { id: 'all', label: `Todos (${orders.length})` },
                { id: 'active', label: 'En proceso / Activos' },
                { id: 'delivered', label: 'Entregados' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setFilterTab(tab.id)}
                  className={`text-xs font-bold px-3.5 py-1.5 rounded-xl transition-all ${
                    filterTab === tab.id
                      ? 'bg-white text-gray-950 shadow-xs'
                      : 'text-gray-500 hover:text-gray-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="text-xs text-gray-500">
              Mostrando pedidos de: <strong className="text-gray-900">{activeEmail}</strong>
            </div>
          </div>

          {/* Skeleton de Carga */}
          {isLoading && (
            <div className="space-y-4">
              <div className="card h-28 animate-pulse bg-gray-100" />
              <div className="card h-28 animate-pulse bg-gray-100" />
            </div>
          )}

          {/* Lista Vacía */}
          {!isLoading && filteredOrders.length === 0 && (
            <div className="card p-12 text-center max-w-lg mx-auto space-y-4 my-8 border-dashed border-2">
              <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center mx-auto text-gray-400">
                <ShoppingBag size={28} />
              </div>
              <h3 className="text-lg font-bold text-gray-900">No hay pedidos en esta sección</h3>
              <p className="text-xs text-gray-500 leading-relaxed">
                Aún no registras pedidos con este estado. Explora nuestras tortas y postres artesanales.
              </p>
              <Link to="/catalogo" className="btn-primary inline-flex text-xs px-6 py-2.5">
                Ver catálogo completo
              </Link>
            </div>
          )}

          {/* Grid / Lista de Pedidos */}
          <div className="grid grid-cols-1 gap-4">
            {filteredOrders.map((order) => {
              const statusCfg = STATUS_BADGES[order.status] || STATUS_BADGES.pending
              const StatusIcon = statusCfg.icon

              return (
                <div
                  key={order.id}
                  className="card p-5 sm:p-6 hover:shadow-md transition-all border border-gray-200 flex flex-col md:flex-row md:items-center justify-between gap-5 group"
                >
                  {/* Info izquierda: Código, fecha y estado */}
                  <div className="space-y-3 flex-1">
                    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                      <span className="text-lg font-black font-mono tracking-tight text-gray-950">
                        {order.order_number}
                      </span>

                      {/* Botón copiar código */}
                      <button
                        type="button"
                        onClick={() => handleCopy(order.order_number)}
                        className="text-gray-400 hover:text-gray-700 p-1 rounded-md hover:bg-gray-100 transition-colors"
                        title="Copiar código"
                      >
                        {copiedId === order.order_number ? (
                          <Check size={14} className="text-emerald-600" />
                        ) : (
                          <Copy size={14} />
                        )}
                      </button>

                      {/* Badge de Estado */}
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full border ${statusCfg.bg}`}
                      >
                        <StatusIcon size={13} />
                        <span>{statusCfg.label}</span>
                      </span>

                      <span className="text-xs text-gray-400 hidden sm:inline">·</span>

                      {/* Fecha de pedido */}
                      <span className="text-xs text-gray-500 flex items-center gap-1">
                        <Calendar size={13} className="text-gray-400" />
                        <span>{formatDate(order.created_at)}</span>
                      </span>
                    </div>

                    {/* Resumen de Productos */}
                    <div className="space-y-1">
                      {order.items?.map((item) => (
                        <div key={item.id} className="text-xs text-gray-700 flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-brand-400 shrink-0" />
                          <span className="font-semibold">{item.product_name}</span>
                          <span className="text-gray-400">x{item.quantity}</span>
                          {item.size && <span className="text-gray-400">({item.size})</span>}
                        </div>
                      ))}
                    </div>

                    {/* Datos de Entrega */}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500 pt-1">
                      <span className="flex items-center gap-1 truncate">
                        <MapPin size={13} className="text-gray-400 shrink-0" />
                        <span>{order.district} · {order.address}</span>
                      </span>

                      {order.delivery_date && (
                        <span className="flex items-center gap-1 text-brand-700 font-medium">
                          <Clock size={13} className="text-brand-500 shrink-0" />
                          <span>Entrega: {order.delivery_date} {order.delivery_time ? `(${order.delivery_time})` : ''}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Info derecha: Total y Botón de Seguimiento */}
                  <div className="flex md:flex-col items-center md:items-end justify-between border-t md:border-t-0 pt-3 md:pt-0 border-gray-100 gap-3 shrink-0">
                    <div>
                      <span className="text-[11px] text-gray-400 block md:text-right">Total del pedido</span>
                      <span className="text-xl sm:text-2xl font-black text-gray-950 md:text-right block">
                        S/ {Number(order.total).toFixed(2)}
                      </span>
                    </div>

                    <Link
                      to={`/seguimiento/${order.order_number}`}
                      className="btn-primary text-xs py-2.5 px-4 rounded-xl shadow-xs inline-flex items-center gap-1.5 group-hover:scale-102 transition-transform"
                    >
                      <span>Ver seguimiento</span>
                      <ArrowRight size={14} />
                    </Link>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
