import { useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  CheckCircle, Clock, Package, Truck, MapPin, Calendar,
  User, Copy, Check, Download, Mail, ArrowRight, Search,
  RefreshCw, Cake, ShieldCheck, Sparkles, Phone, CreditCard,
  Building2, Smartphone, Banknote
} from 'lucide-react'
import api from '../../lib/api'
import toast from 'react-hot-toast'

const TIMELINE_STEPS = [
  { key: 'pending', label: 'Registrado', icon: CheckCircle },
  { key: 'confirmed', label: 'En revisión', icon: Clock },
  { key: 'preparing', label: 'En preparación', icon: Cake },
  { key: 'on_way', label: 'En camino', icon: Truck },
  { key: 'delivered', label: 'Entregado', icon: CheckCircle },
]

const STATUS_KEYS = ['pending', 'confirmed', 'preparing', 'on_way', 'delivered']

export default function TrackingPage() {
  const { orderNumber: paramOrder } = useParams()
  const [query, setQuery] = useState(paramOrder || '')
  const [searchNum, setSearchNum] = useState(paramOrder || '')
  const [copied, setCopied] = useState(false)
  const navigate = useNavigate()

  const { data: order, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: ['track', searchNum],
    queryFn: () => api.get(`/orders/track/${searchNum}`).then((r) => r.data),
    enabled: !!searchNum,
  })

  const handleCopyCode = (code) => {
    navigator.clipboard.writeText(code)
    setCopied(true)
    toast.success('¡Código de pedido copiado!')
    setTimeout(() => setCopied(false), 2200)
  }

  const handlePrint = () => {
    window.print()
  }

  // Máscara amigable para el correo (ej: l***@gmail.com)
  const maskEmail = (email) => {
    if (!email || !email.includes('@')) return email || ''
    const [user, domain] = email.split('@')
    if (user.length <= 2) return `${user[0]}*@${domain}`
    return `${user[0]}***@${domain}`
  }

  // Formato de hora amigable
  const formatTime = (dateString) => {
    if (!dateString) return ''
    try {
      const d = new Date(dateString)
      return d.toLocaleTimeString('es-PE', { hour: 'numeric', minute: '2-digit', hour12: true })
    } catch {
      return ''
    }
  }

  // Índice de paso actual en el timeline
  const getStepIndex = (status) => {
    if (!status) return 0
    if (status === 'ready') return 2 // 'ready' mapea a preparación
    const idx = STATUS_KEYS.indexOf(status)
    return idx >= 0 ? idx : 0
  }

  const currentStepIdx = order ? getStepIndex(order.status) : 0

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      {/* ── Buscador rápido superior ── */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6 pb-4 border-b border-gray-100">
        <Link
          to="/catalogo"
          className="text-xs sm:text-sm font-semibold text-gray-500 hover:text-gray-900 transition-colors"
        >
          ← Volver al catálogo
        </Link>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <input
              type="text"
              placeholder="Buscar pedido (DG-2026-XXXX)"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && query.trim()) {
                  setSearchNum(query.trim())
                  navigate(`/seguimiento/${query.trim()}`)
                }
              }}
              className="input text-xs py-2 pl-8 pr-3"
            />
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
          </div>
          <button
            type="button"
            onClick={() => {
              if (query.trim()) {
                setSearchNum(query.trim())
                navigate(`/seguimiento/${query.trim()}`)
              }
            }}
            className="btn-secondary text-xs py-2 px-3 shrink-0"
          >
            Buscar
          </button>
        </div>
      </div>

      {/* ── Estado de Carga ── */}
      {isLoading && (
        <div className="space-y-4 max-w-2xl mx-auto py-12">
          <div className="card h-40 animate-pulse bg-gray-100" />
          <div className="card h-28 animate-pulse bg-gray-100" />
        </div>
      )}

      {/* ── Error si no encuentra el pedido ── */}
      {error && (
        <div className="card p-10 text-center max-w-lg mx-auto space-y-4 my-8">
          <div className="w-16 h-16 bg-amber-50 rounded-2xl flex items-center justify-center mx-auto text-amber-600">
            <Search size={28} />
          </div>
          <h2 className="text-xl font-bold text-gray-900">No encontramos tu pedido</h2>
          <p className="text-sm text-gray-500 leading-relaxed">
            Verifica que el número de pedido ingresado sea el correcto (por ejemplo, <strong>DG-2026-0001</strong>).
          </p>
          <Link to="/catalogo" className="btn-primary inline-flex">
            Ir a la tienda
          </Link>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════
          VISTA PRINCIPAL DEL PEDIDO (INSPIRADA EN ALCANFORES)
      ══════════════════════════════════════════════════════════ */}
      {order && (
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          {/* ── COLUMNA IZQUIERDA: CONFIRMACIÓN Y ESTADO ── */}
          <div className="flex-1 w-full space-y-5">
            {/* 1. Tarjeta Hero Amarilla / Crema Pastelera */}
            <div className="bg-[#fef9ee] border border-[#f5e6c8] rounded-3xl p-6 sm:p-7 relative overflow-hidden flex flex-col sm:flex-row items-center sm:items-start gap-5 shadow-xs">
              {/* Ilustración amigable */}
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-gradient-to-tr from-amber-400 via-rose-300 to-brand-500 border border-[#ebd8b3] flex items-center justify-center text-gray-950 shrink-0 shadow-sm">
                <Cake size={44} className="text-gray-950" />
              </div>

              <div className="text-center sm:text-left space-y-2 flex-1">
                {/* Badge de estado en revisión */}
                <div className="inline-flex items-center gap-1.5 bg-amber-100/90 text-amber-900 text-xs font-bold px-3 py-1 rounded-full border border-amber-300/60">
                  <Clock size={13} className="text-amber-700" />
                  <span>
                    {order.status === 'delivered'
                      ? 'Pedido entregado con éxito'
                      : order.status === 'on_way'
                      ? 'En camino a tu dirección'
                      : order.status === 'preparing'
                      ? 'Horneando con amor'
                      : 'En revisión'}
                  </span>
                </div>

                <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-950 tracking-tight leading-snug">
                  {order.status === 'delivered'
                    ? '¡Tu pedido fue entregado!'
                    : '¡Gracias por su compra! Tu pedido está registrado'}
                </h1>

                <p className="text-xs sm:text-sm text-gray-600 font-medium leading-relaxed flex items-center justify-center sm:justify-start gap-1.5">
                  <ShieldCheck size={16} className="text-emerald-600 shrink-0" />
                  <span>Recibimos tu pedido. Lo validamos en minutos y comenzamos su preparación.</span>
                </p>
              </div>
            </div>

            {/* 2. Tarjeta de Código (Estilo Cupón / Ticket Oscuro con muescas) */}
            <div className="bg-[#111827] text-white rounded-3xl p-5 sm:p-6 shadow-xl relative overflow-hidden">
              {/* Muescas circulares laterales de ticket */}
              <div className="absolute -left-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-gray-50" />
              <div className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-gray-50" />

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-2 sm:px-4">
                <div>
                  <span className="text-[11px] font-extrabold uppercase tracking-widest text-gray-400 block mb-1">
                    Tu código de pedido
                  </span>
                  <div className="text-2xl sm:text-3xl font-black font-mono tracking-wider text-white">
                    {order.order_number}
                  </div>
                  <p className="text-xs text-gray-400 mt-1">
                    Guárdalo para hacer seguimiento a tu entrega.
                  </p>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={() => handleCopyCode(order.order_number)}
                    className="inline-flex items-center gap-1.5 bg-white text-gray-900 hover:bg-gray-100 text-xs font-bold px-3.5 py-2 rounded-xl transition-all shadow-sm active:scale-95"
                  >
                    {copied ? (
                      <>
                        <Check size={14} className="text-emerald-600" />
                        <span className="text-emerald-700">¡Copiado!</span>
                      </>
                    ) : (
                      <>
                        <Copy size={14} />
                        <span>Copiar</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handlePrint}
                    className="inline-flex items-center gap-1.5 bg-gray-800 text-gray-200 hover:bg-gray-700 hover:text-white text-xs font-bold px-3.5 py-2 rounded-xl transition-all border border-gray-700 shadow-sm"
                  >
                    <Download size={14} />
                    <span>Constancia</span>
                  </button>
                </div>
              </div>
            </div>

            {/* 3. Línea de Tiempo Horizontal (Progreso del pedido) */}
            <div className="card p-6 shadow-sm border border-gray-200/90">
              <div className="flex items-center justify-between mb-6">
                <span className="text-xs font-extrabold uppercase tracking-wider text-gray-500">
                  Progreso del pedido
                </span>
                <button
                  type="button"
                  onClick={() => refetch()}
                  disabled={isFetching}
                  className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1"
                >
                  <RefreshCw size={12} className={isFetching ? 'animate-spin' : ''} />
                  <span>Actualizar</span>
                </button>
              </div>

              {/* Steps horizontales */}
              <div className="grid grid-cols-5 gap-1 sm:gap-2 text-center relative">
                {TIMELINE_STEPS.map((s, idx) => {
                  const isDone = idx < currentStepIdx
                  const isCurrent = idx === currentStepIdx
                  const isFuture = idx > currentStepIdx

                  return (
                    <div key={s.key} className="flex flex-col items-center gap-2 relative z-10">
                      {/* Icono del paso */}
                      <div
                        className={`w-9 h-9 sm:w-11 sm:h-11 rounded-full flex items-center justify-center transition-all ${
                          isDone
                            ? 'bg-emerald-600 text-white shadow-sm'
                            : isCurrent
                            ? 'bg-amber-400 text-amber-950 ring-4 ring-amber-100 shadow-sm font-bold'
                            : 'border-2 border-gray-200 text-gray-300 bg-white'
                        }`}
                      >
                        {isDone ? (
                          <Check size={18} strokeWidth={2.8} />
                        ) : isCurrent ? (
                          <Clock size={18} className="animate-pulse" />
                        ) : (
                          <div className="w-2.5 h-2.5 rounded-full bg-gray-300" />
                        )}
                      </div>

                      {/* Texto del paso */}
                      <div>
                        <p
                          className={`text-[11px] sm:text-xs font-bold leading-tight ${
                            isCurrent
                              ? 'text-gray-950'
                              : isDone
                              ? 'text-emerald-700'
                              : 'text-gray-400 font-normal'
                          }`}
                        >
                          {s.label}
                        </p>
                        {idx === 0 && (
                          <span className="text-[10px] text-gray-400 block mt-0.5">
                            {formatTime(order.created_at)}
                          </span>
                        )}
                      </div>
                    </div>
                  )
                })}

                {/* Línea conectora de fondo */}
                <div className="absolute top-4 sm:top-5 left-6 right-6 h-0.5 bg-gray-200 -z-0" />
              </div>
            </div>

            {/* 4. Tarjeta "Te enviamos una copia" (SOLO AL CORREO, sin WhatsApp) */}
            <div className="card p-5 sm:p-6 shadow-sm border border-gray-200/90 space-y-3">
              <h3 className="font-bold text-gray-950 text-sm">
                Te enviamos una copia
              </h3>

              <div className="flex items-start gap-3 bg-gray-50/80 rounded-2xl p-3.5 border border-gray-100">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <Mail size={18} />
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-900">
                    Correo a {maskEmail(order.customer_email)}
                  </p>
                  <p className="text-[11px] text-gray-500 mt-0.5 leading-relaxed">
                    Te notificaremos las actualizaciones del estado de tu pedido a este correo electrónico.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* ── COLUMNA DERECHA: RESUMEN LATERAL (TU PEDIDO) ── */}
          <div className="w-full lg:w-80 shrink-0">
            <div className="card p-5 sm:p-6 sticky top-24 space-y-5 border border-gray-200/90 shadow-lg">
              {/* Cabecera */}
              <div className="pb-3 border-b border-gray-100">
                <span className="text-xs font-extrabold uppercase tracking-wider text-gray-500">
                  Tu pedido
                </span>
              </div>

              {/* Lista de Productos del Pedido */}
              <div className="space-y-3 max-h-56 overflow-y-auto pr-1">
                {order.items?.map((item) => (
                  <div key={item.id} className="flex items-start justify-between text-xs gap-2">
                    <div className="flex items-start gap-2.5 truncate">
                      <div className="w-8 h-8 rounded-lg bg-brand-50 flex items-center justify-center text-brand-600 shrink-0 text-sm">
                        🎂
                      </div>
                      <div className="truncate">
                        <p className="font-bold text-gray-900 truncate">{item.product_name}</p>
                        <p className="text-[10px] text-gray-400">
                          {item.quantity} und. {item.size ? `· ${item.size}` : ''}
                        </p>
                      </div>
                    </div>
                    <span className="font-bold text-gray-800 shrink-0">
                      S/ {Number(item.subtotal).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Información de entrega */}
              <div className="bg-gray-50 rounded-2xl p-3.5 space-y-2 text-xs border border-gray-100">
                <div className="flex items-center gap-2 text-gray-700 font-medium">
                  <Calendar size={13} className="text-gray-400 shrink-0" />
                  <span>{order.delivery_date}</span>
                  {order.delivery_time && (
                    <span className="text-gray-400">({order.delivery_time})</span>
                  )}
                </div>

                <div className="flex items-start gap-2 text-gray-700">
                  <MapPin size={13} className="text-gray-400 shrink-0 mt-0.5" />
                  <span className="truncate">{order.district} · {order.address}</span>
                </div>

                <div className="flex items-center gap-2 text-gray-700 pt-1 border-t border-gray-200/60">
                  <User size={13} className="text-gray-400 shrink-0" />
                  <span className="font-semibold truncate">{order.customer_name}</span>
                </div>
              </div>

              {/* Desglose Económico */}
              <div className="border-t border-gray-100 pt-3 space-y-1.5 text-xs text-gray-500">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-semibold text-gray-700">S/ {Number(order.subtotal).toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Delivery ({order.district})</span>
                  <span className="font-semibold text-gray-700">S/ {Number(order.delivery_cost).toFixed(2)}</span>
                </div>
                <div className="flex items-baseline justify-between pt-2 border-t border-gray-100">
                  <span className="font-extrabold text-gray-900 text-sm">Total</span>
                  <span className="font-black text-2xl text-emerald-700">
                    S/ {Number(order.total).toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Método de Pago Empleado */}
              <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-xl p-3 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <Smartphone size={15} className="text-emerald-700" />
                  <span className="font-bold text-emerald-950 uppercase">
                    {order.payment_method || 'Yape'}
                  </span>
                </div>
                <span className="font-black text-emerald-800">
                  S/ {Number(order.total).toFixed(2)}
                </span>
              </div>

              {/* Botón Ver Estado / Actualizar */}
              <button
                type="button"
                onClick={() => refetch()}
                className="btn-primary w-full py-3 text-xs font-bold justify-center shadow-lg shadow-brand-500/20"
              >
                <RefreshCw size={14} className={isFetching ? 'animate-spin' : ''} />
                <span>Ver estado en vivo</span>
              </button>

              {/* Enlace para hacer otro pedido */}
              <div className="text-center pt-1">
                <Link
                  to="/catalogo"
                  className="text-xs font-bold text-gray-500 hover:text-gray-900 transition-colors inline-flex items-center gap-1"
                >
                  <Cake size={13} />
                  <span>Realizar otro pedido</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
