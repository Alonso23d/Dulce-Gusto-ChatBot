import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Search, RefreshCw, ChevronLeft, ChevronRight, X, Eye, CheckCircle2,
  Clock, Package, Truck, Cake, CakeSlice, DollarSign, Calendar, MapPin, User,
  Phone, Copy, Check, ExternalLink, Image, AlertCircle, Sparkles
} from 'lucide-react'
import api from '../../lib/api'
import toast from 'react-hot-toast'
import { useThemeStore } from '../../store/useThemeStore'

const STATUS_CONFIG = {
  pending:   { label: 'En revisión',     badge: 'bg-amber-100 text-amber-900 border-amber-300', icon: Clock, next: ['confirmed', 'cancelled'] },
  confirmed: { label: 'Confirmado',      badge: 'bg-blue-100 text-blue-900 border-blue-300', icon: CheckCircle2, next: ['preparing', 'cancelled'] },
  preparing: { label: 'En preparación',  badge: 'bg-orange-100 text-orange-900 border-orange-300', icon: Cake, next: ['ready', 'cancelled'] },
  ready:     { label: 'Listo para envío',badge: 'bg-purple-100 text-purple-900 border-purple-300', icon: Package, next: ['on_way', 'cancelled'] },
  on_way:    { label: 'En camino',       badge: 'bg-indigo-100 text-indigo-900 border-indigo-300', icon: Truck, next: ['delivered', 'cancelled'] },
  delivered: { label: 'Entregado',       badge: 'bg-emerald-100 text-emerald-900 border-emerald-300', icon: CheckCircle2, next: [] },
  cancelled: { label: 'Cancelado',       badge: 'bg-red-100 text-red-900 border-red-300', icon: X, next: [] },
}

const PAYMENT_LABELS = {
  yape: { label: 'Yape', color: 'bg-purple-100 text-purple-800 border-purple-200' },
  plin: { label: 'Plin', color: 'bg-teal-100 text-teal-800 border-teal-200' },
  visa: { label: 'Tarjeta', color: 'bg-blue-100 text-blue-800 border-blue-200' },
  bcp: { label: 'BCP', color: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
  transfer: { label: 'Transf.', color: 'bg-gray-100 text-gray-800 border-gray-200' },
  cash: { label: 'Efectivo', color: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
}

export default function OrdersPage() {
  const qc = useQueryClient()
  const { theme } = useThemeStore()
  const dark = theme === 'dark'

  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [selected, setSelected] = useState(null)
  const [cancelReason, setCancelReason] = useState('')
  const [copiedId, setCopiedId] = useState(null)

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['admin-orders', page, search, statusFilter],
    queryFn: () =>
      api.get(`/admin/orders?page=${page}&search=${search}&status=${statusFilter}`).then((r) => r.data),
  })

  const statusMutation = useMutation({
    mutationFn: ({ id, status, reason }) =>
      api.patch(`/admin/orders/${id}/status`, { status, cancellation_reason: reason }),
    onSuccess: () => {
      qc.invalidateQueries(['admin-orders'])
      qc.invalidateQueries(['admin-dashboard'])
      qc.invalidateQueries(['admin-stats-badge'])
      setSelected(null)
      toast.success('Estado del pedido actualizado')
    },
    onError: () => toast.error('Error al actualizar estado'),
  })

  const handleCopy = (code) => {
    navigator.clipboard.writeText(code)
    setCopiedId(code)
    toast.success('¡Código copiado!')
    setTimeout(() => setCopiedId(null), 2000)
  }

  const orders = data?.data || []
  const meta = data || {}

  const txt = dark ? 'text-white' : 'text-gray-950'
  const sub = dark ? 'text-gray-400' : 'text-gray-500'
  const cardCls = dark ? 'bg-[#1a1122] border-gray-800' : 'bg-white border-[#f0e4d8]'

  // Base URL para vouchers
  const backendBase = (import.meta.env.VITE_API_URL || 'https://dulce-gusto-backend-c299.onrender.com/api').replace(/\/api\/?$/, '')

  return (
    <div className="p-5 sm:p-8 space-y-6 animate-in fade-in duration-200">
      {/* ── Encabezado ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-200 dark:border-gray-800">
        <div>
          <div className="flex items-center gap-2 text-brand-600 text-xs font-extrabold uppercase tracking-widest mb-1">
            <CakeSlice size={15} />
            <span>Taller de Producción</span>
          </div>
          <h1 className={`text-2xl sm:text-3xl font-extrabold ${txt} tracking-tight`}>
            Gestión de Pedidos
          </h1>
          <p className={`${sub} text-xs sm:text-sm mt-0.5`}>
            {meta.total || 0} pedidos registrados en total
          </p>
        </div>

        <button
          onClick={() => qc.invalidateQueries(['admin-orders'])}
          disabled={isFetching}
          className="btn-secondary text-xs py-2 px-3.5 inline-flex items-center gap-1.5 self-start sm:self-auto"
        >
          <RefreshCw size={13} className={isFetching ? 'animate-spin' : ''} />
          <span>Actualizar lista</span>
        </button>
      </div>

      {/* ── Filtros Rápidos (Pestañas de Estado + Buscador) ── */}
      <div className="space-y-3">
        {/* Pestañas de estado rápido */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
          {[
            { id: '', label: 'Todos los pedidos' },
            { id: 'pending', label: 'En revisión (Nuevos)' },
            { id: 'confirmed', label: 'Confirmados' },
            { id: 'preparing', label: 'En preparación' },
            { id: 'on_way', label: 'En camino' },
            { id: 'delivered', label: 'Entregados' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => { setStatusFilter(tab.id); setPage(1) }}
              className={`text-xs font-bold px-3.5 py-1.5 rounded-xl border transition-all whitespace-nowrap shrink-0 ${
                statusFilter === tab.id
                  ? 'bg-brand-600 text-white border-brand-600 shadow-xs'
                  : dark
                  ? 'bg-gray-800 text-gray-300 border-gray-700 hover:bg-gray-700'
                  : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Buscador */}
        <div className="relative max-w-md">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            className="input text-xs py-2 pl-9 pr-3 w-full"
            placeholder="Buscar por código (DG-...), cliente o teléfono..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
          />
        </div>
      </div>

      {/* ── Tabla Principal de Pedidos ── */}
      <div className={`card overflow-hidden border rounded-3xl ${cardCls} shadow-sm`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className={`border-b ${dark ? 'border-gray-800 bg-gray-800/40 text-gray-400' : 'border-gray-100 bg-gray-50/70 text-gray-500'} font-bold`}>
                <th className="py-3 px-4">Código</th>
                <th className="py-3 px-4">Cliente / Contacto</th>
                <th className="py-3 px-4">Distrito & Entrega</th>
                <th className="py-3 px-4">Pasteles & Productos</th>
                <th className="py-3 px-4">Total</th>
                <th className="py-3 px-4">Pago</th>
                <th className="py-3 px-4">Estado</th>
                <th className="py-3 px-4 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {isLoading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={8} className="p-4">
                      <div className="h-4 bg-gray-200 dark:bg-gray-800 rounded animate-pulse" />
                    </td>
                  </tr>
                ))
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-12 text-center text-gray-400">
                    No se encontraron pedidos con los filtros seleccionados.
                  </td>
                </tr>
              ) : (
                orders.map((o) => {
                  const cfg = STATUS_CONFIG[o.status] || STATUS_CONFIG.pending
                  const pay = PAYMENT_LABELS[o.payment_method] || { label: o.payment_method, color: 'bg-gray-100 text-gray-700' }

                  return (
                    <tr key={o.id} className="hover:bg-gray-50/60 dark:hover:bg-gray-800/30 transition-colors">
                      {/* Código */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-black text-gray-950 dark:text-gray-100">
                            {o.order_number}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopy(o.order_number)}
                            className="text-gray-400 hover:text-gray-600"
                            title="Copiar código"
                          >
                            {copiedId === o.order_number ? (
                              <Check size={12} className="text-emerald-600" />
                            ) : (
                              <Copy size={12} />
                            )}
                          </button>
                        </div>
                        <span className="text-[10px] text-gray-400 block mt-0.5">
                          {new Date(o.created_at).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </td>

                      {/* Cliente */}
                      <td className="py-3 px-4">
                        <p className={`font-bold text-xs ${txt}`}>{o.customer_name}</p>
                        <a
                          href={`https://wa.me/51${o.customer_phone?.replace(/\D/g, '')}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center gap-1 font-medium mt-0.5"
                          title="Contactar por WhatsApp"
                        >
                          <Phone size={10} />
                          <span>{o.customer_phone}</span>
                        </a>
                      </td>

                      {/* Entrega */}
                      <td className="py-3 px-4 text-gray-600 dark:text-gray-400">
                        <p className="font-semibold text-gray-800 dark:text-gray-200">{o.district}</p>
                        <p className="text-[10px] text-gray-400 truncate max-w-[140px]">{o.address}</p>
                        {o.delivery_date && (
                          <span className="text-[10px] text-brand-600 font-medium block">
                            Fecha: {o.delivery_date.split('T')[0]}
                          </span>
                        )}
                      </td>

                      {/* Productos Resumen */}
                      <td className="py-3 px-4">
                        <div className="space-y-0.5 max-w-[200px]">
                          {o.items?.map((item) => (
                            <div key={item.id} className="text-[11px] text-gray-700 dark:text-gray-300 truncate">
                              <strong>{item.quantity}x</strong> {item.product_name}
                            </div>
                          ))}
                        </div>
                      </td>

                      {/* Total */}
                      <td className="py-3 px-4 font-black text-sm text-emerald-700 dark:text-emerald-400">
                        S/ {Number(o.total).toFixed(2)}
                      </td>

                      {/* Método de Pago */}
                      <td className="py-3 px-4">
                        <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-md border ${pay.color}`}>
                          {pay.label}
                        </span>
                        {o.voucher_path && (
                          <span className="text-[9px] text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1 mt-0.5">
                            <CheckCircle2 size={10} className="shrink-0" />
                            <span>Con voucher</span>
                          </span>
                        )}
                      </td>

                      {/* Estado */}
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full border ${cfg.badge}`}>
                          <span>{cfg.label}</span>
                        </span>
                      </td>

                      {/* Acciones */}
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => setSelected(o)}
                          className="btn-primary text-xs py-1.5 px-3 rounded-xl shadow-2xs font-bold"
                        >
                          Gestionar
                        </button>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Paginación */}
        {meta.last_page > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100 dark:border-gray-800 text-xs">
            <span className={sub}>Página {page} de {meta.last_page}</span>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((p) => p - 1)}
                disabled={page === 1}
                className="btn-secondary text-xs py-1 px-3 disabled:opacity-40"
              >
                <ChevronLeft size={14} />
              </button>
              <button
                onClick={() => setPage((p) => p + 1)}
                disabled={page === meta.last_page}
                className="btn-secondary text-xs py-1 px-3 disabled:opacity-40"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ══════════════════════════════════════════════════════════
          MODAL DE DETALLE Y GESTIÓN DE ORDEN (GOURMET VOUCHER)
      ══════════════════════════════════════════════════════════ */}
      {selected && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-in fade-in duration-150">
          <div className={`rounded-3xl shadow-2xl w-full max-w-xl max-h-[92vh] overflow-y-auto border ${cardCls} p-6 sm:p-7 space-y-5 relative`}>
            {/* Cabecera del modal */}
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-gray-800">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-brand-600 block">
                  Ficha de Pedido
                </span>
                <h2 className={`text-xl font-black font-mono ${txt}`}>{selected.order_number}</h2>
              </div>
              <button
                onClick={() => setSelected(null)}
                className="p-2 rounded-xl text-gray-400 hover:text-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Datos del Cliente y Despacho */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="bg-gray-50 dark:bg-gray-800/50 p-3.5 rounded-2xl space-y-1 border border-gray-100 dark:border-gray-700">
                <span className="text-[10px] font-bold text-gray-400 uppercase">Cliente</span>
                <p className={`font-bold text-sm ${txt}`}>{selected.customer_name}</p>
                <p className="text-gray-500">{selected.customer_email}</p>
                <a
                  href={`https://wa.me/51${selected.customer_phone?.replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-600 font-bold hover:underline inline-flex items-center gap-1 mt-1"
                >
                  <Phone size={12} />
                  <span>{selected.customer_phone} (WhatsApp)</span>
                </a>
              </div>

              <div className="bg-gray-50 dark:bg-gray-800/50 p-3.5 rounded-2xl space-y-1 border border-gray-100 dark:border-gray-700">
                <span className="text-[10px] font-bold text-gray-400 uppercase">Entrega en Lima</span>
                <p className={`font-bold ${txt}`}>{selected.district}</p>
                <p className="text-gray-500">{selected.address}</p>
                <p className="text-brand-600 font-medium">
                  Fecha: {selected.delivery_date?.split('T')[0]} ({selected.delivery_time || 'Horario flexible'})
                </p>
              </div>
            </div>

            {/* Lista de Pasteles */}
            <div className="space-y-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-gray-500">
                Pasteles en preparación
              </span>
              <div className="border border-gray-100 dark:border-gray-800 rounded-2xl p-3.5 space-y-2 text-xs">
                {selected.items?.map((item) => (
                  <div key={item.id} className="flex justify-between items-center py-1">
                    <div>
                      <p className={`font-bold ${txt}`}>{item.product_name}</p>
                      <p className="text-[11px] text-gray-400">
                        Cantidad: {item.quantity} {item.size ? `· ${item.size}` : ''}
                      </p>
                    </div>
                    <span className="font-mono font-bold text-gray-900 dark:text-gray-100">
                      S/ {Number(item.subtotal).toFixed(2)}
                    </span>
                  </div>
                ))}
                <div className="border-t border-gray-100 dark:border-gray-800 pt-2 flex justify-between font-black text-sm">
                  <span>Total Cobrado</span>
                  <span className="text-emerald-700 dark:text-emerald-400">
                    S/ {Number(selected.total).toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            {/* Comprobante de Pago / Voucher */}
            <div className="space-y-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-gray-500">
                Comprobante de Pago ({selected.payment_method?.toUpperCase()})
              </span>

              {selected.voucher_path ? (
                <div className="border border-emerald-200 bg-emerald-50/30 rounded-2xl p-3 text-center">
                  <a
                    href={`${backendBase}/storage/${selected.voucher_path}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block group"
                  >
                    <img
                      src={`${backendBase}/storage/${selected.voucher_path}`}
                      alt="Comprobante"
                      className="w-full max-h-56 object-contain rounded-xl border border-emerald-300 shadow-sm mx-auto group-hover:scale-102 transition-transform"
                    />
                    <span className="text-xs text-emerald-700 font-bold mt-2 inline-flex items-center gap-1 hover:underline">
                      <ExternalLink size={12} />
                      <span>Ver imagen original en tamaño completo</span>
                    </span>
                  </a>
                </div>
              ) : (
                <div className="border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-2xl p-4 text-center text-xs text-gray-400">
                  <Image size={24} className="mx-auto mb-1 text-gray-300" />
                  <span>El cliente no adjuntó imagen de voucher (ej: pago en efectivo).</span>
                </div>
              )}
            </div>

            {/* Acciones de cambio de estado */}
            <div className="space-y-2 pt-2 border-t border-gray-100 dark:border-gray-800">
              <span className="text-xs font-extrabold uppercase tracking-wider text-gray-500">
                Acción siguiente en el Taller
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {selected.status === 'pending' && (
                  <button
                    onClick={() => statusMutation.mutate({ id: selected.id, status: 'confirmed' })}
                    disabled={statusMutation.isPending}
                    className="btn-primary text-xs py-2.5 font-bold justify-center inline-flex items-center gap-1.5"
                  >
                    <CheckCircle2 size={14} />
                    <span>Confirmar pedido</span>
                  </button>
                )}

                {['pending', 'confirmed'].includes(selected.status) && (
                  <button
                    onClick={() => statusMutation.mutate({ id: selected.id, status: 'preparing' })}
                    disabled={statusMutation.isPending}
                    className="btn-primary bg-orange-600 hover:bg-orange-700 text-xs py-2.5 font-bold justify-center inline-flex items-center gap-1.5"
                  >
                    <Cake size={14} />
                    <span>Mandar a preparación</span>
                  </button>
                )}

                {selected.status === 'preparing' && (
                  <button
                    onClick={() => statusMutation.mutate({ id: selected.id, status: 'ready' })}
                    disabled={statusMutation.isPending}
                    className="btn-primary bg-purple-600 hover:bg-purple-700 text-xs py-2.5 font-bold justify-center inline-flex items-center gap-1.5"
                  >
                    <Package size={14} />
                    <span>Listo para despacho</span>
                  </button>
                )}

                {['ready', 'preparing'].includes(selected.status) && (
                  <button
                    onClick={() => statusMutation.mutate({ id: selected.id, status: 'on_way' })}
                    disabled={statusMutation.isPending}
                    className="btn-primary bg-indigo-600 hover:bg-indigo-700 text-xs py-2.5 font-bold justify-center inline-flex items-center gap-1.5"
                  >
                    <Truck size={14} />
                    <span>Enviar con motorizado</span>
                  </button>
                )}

                {selected.status === 'on_way' && (
                  <button
                    onClick={() => statusMutation.mutate({ id: selected.id, status: 'delivered' })}
                    disabled={statusMutation.isPending}
                    className="btn-primary bg-emerald-600 hover:bg-emerald-700 text-xs py-2.5 font-bold justify-center inline-flex items-center gap-1.5"
                  >
                    <CheckCircle2 size={14} />
                    <span>Marcar como entregado</span>
                  </button>
                )}

                {selected.status !== 'delivered' && selected.status !== 'cancelled' && (
                  <button
                    onClick={() => statusMutation.mutate({ id: selected.id, status: 'cancelled', reason: 'Cancelado por administración' })}
                    disabled={statusMutation.isPending}
                    className="btn-secondary text-red-600 hover:bg-red-50 text-xs py-2.5 font-bold justify-center"
                  >
                    Cancelar pedido
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
