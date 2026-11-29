import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Minus, Plus, Trash2, ShoppingBag, ChevronRight,
  Sparkles, CheckCircle2, CakeSlice, Cake, ArrowRight, Package
} from 'lucide-react'
import { useCartStore } from '../../store/useCartStore'
import { useAuthStore } from '../../store/useAuthStore'

export default function CartPage() {
  const { items, removeItem, updateQuantity, total } = useCartStore()
  const user = useAuthStore((s) => s.user)

  // Revisar si se acaba de registrar un pedido recientemente (ÚNICAMENTE si el usuario está autenticado)
  const [recentOrder] = useState(() => {
    try {
      const currentUser = JSON.parse(localStorage.getItem('user') || 'null')
      // Si la sesión está cerrada, NUNCA mostrar información de pedidos anteriores
      if (!currentUser) {
        localStorage.removeItem('dulce_last_order')
        return null
      }

      const stored = localStorage.getItem('dulce_last_order')
      if (!stored) return null
      const parsed = JSON.parse(stored)

      // Si el pedido no coincide con el usuario logueado, descartar
      if (parsed.userId && parsed.userId !== currentUser.id) {
        return null
      }

      // Válido si fue en las últimas 3 horas
      const orderTime = new Date(parsed.date).getTime()
      if (Date.now() - orderTime < 3 * 60 * 60 * 1000) {
        return parsed
      }
      return null
    } catch {
      return null
    }
  })

  // Si la sesión no está activa, forzar que recentOrder sea nulo
  const activeRecentOrder = user ? recentOrder : null

  if (items.length === 0) {
    // ── CASO 1: Pedido recién completado ("Gracias por su compra" para el usuario autenticado) ──
    if (activeRecentOrder) {
      return (
        <div className="max-w-2xl mx-auto px-4 py-14 text-center animate-in fade-in duration-300">
          <div className="bg-gradient-to-b from-[#fdfbf7] via-white to-[#fffcf8] border border-[#ebdccb] rounded-3xl p-7 sm:p-10 shadow-xl shadow-amber-950/5 relative overflow-hidden">
            {/* Ícono de felicitación */}
            <div className="w-20 h-20 bg-gradient-to-tr from-amber-400 via-rose-300 to-brand-500 rounded-3xl mx-auto flex items-center justify-center text-gray-950 shadow-md mb-5">
              <Sparkles size={36} className="text-gray-950" />
            </div>

            <div className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 text-xs font-bold px-3 py-1 rounded-full border border-emerald-200 mb-3 shadow-2xs">
              <CheckCircle2 size={13} className="text-emerald-600" />
              <span>¡Pedido registrado exitosamente!</span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-black text-gray-900 tracking-tight mb-3">
              ¡Muchas gracias por su compra!
            </h1>

            <p className="text-gray-600 text-sm sm:text-base leading-relaxed max-w-lg mx-auto mb-6">
              Recibimos tu orden y nuestros maestros pasteleros ya están al tanto para preparar tus delicias artesanales.
            </p>

            {/* Ficha Resumen del Pedido */}
            <div className="bg-[#fcf7ee] border border-[#f0dfc8] rounded-2xl p-5 mb-7 max-w-md mx-auto text-left space-y-2.5 shadow-2xs">
              <div className="flex justify-between items-center text-[11px] text-gray-500 uppercase font-black tracking-wider">
                <span>Código de orden</span>
                <span>Total pagado</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="font-mono text-xl sm:text-2xl font-black text-gray-950">
                  {activeRecentOrder.order_number}
                </span>
                <span className="text-xl sm:text-2xl font-black text-emerald-700">
                  S/ {Number(activeRecentOrder.total || 0).toFixed(2)}
                </span>
              </div>
              <p className="text-[11px] text-gray-500 pt-2 border-t border-[#ebd8bf]">
                Te enviamos una copia de la constancia a tu correo electrónico.
              </p>
            </div>

            {/* Botones de acción */}
            <div className="flex flex-col sm:flex-row gap-3 justify-center max-w-md mx-auto">
              <Link
                to={`/seguimiento/${activeRecentOrder.order_number}`}
                className="btn-primary py-3 px-6 rounded-xl font-bold text-sm shadow-md shadow-brand-500/20 inline-flex items-center justify-center gap-2"
              >
                <span>Ver seguimiento en vivo</span>
                <ArrowRight size={16} />
              </Link>
              <Link
                to="/mis-pedidos"
                className="btn-secondary py-3 px-6 rounded-xl font-bold text-sm inline-flex items-center justify-center gap-1.5"
              >
                <Package size={15} />
                <span>Mis pedidos</span>
              </Link>
            </div>

            <div className="mt-7 pt-5 border-t border-gray-100">
              <Link
                to="/catalogo"
                className="text-xs font-bold text-brand-600 hover:text-brand-700 inline-flex items-center gap-1 hover:underline"
              >
                <span>¿Deseas agregar algo más en un nuevo pedido? Explora el catálogo</span>
                <ChevronRight size={13} />
              </Link>
            </div>
          </div>
        </div>
      )
    }

    // ── CASO 2: Carrito vacío estándar (diseño fino y cálido) ──
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center animate-in fade-in duration-300">
        <div className="bg-[#fdfbf7] border border-[#ebdccb] rounded-3xl p-8 sm:p-10 shadow-sm relative overflow-hidden">
          <div className="w-20 h-20 bg-amber-100 rounded-3xl mx-auto flex items-center justify-center text-amber-700 mb-5 shadow-xs">
            <CakeSlice size={36} />
          </div>

          <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 mb-2 tracking-tight">
            Tu carrito está esperando algo dulce
          </h2>
          <p className="text-gray-500 text-sm leading-relaxed max-w-md mx-auto mb-6">
            Aún no has agregado ninguna delicia artesanal. Descubre nuestras tortas de autor, cupcakes y macarons recién horneados.
          </p>

          {/* Accesos rápidos a categorías */}
          <div className="flex flex-wrap gap-2 justify-center mb-6">
            {['Tortas', 'Cupcakes', 'Macarons', 'Cheesecakes'].map((cat) => (
              <Link
                key={cat}
                to="/catalogo"
                className="text-xs font-bold px-3 py-1.5 rounded-full bg-white border border-[#ebdccb] text-gray-700 hover:border-brand-500 hover:text-brand-600 transition-colors shadow-2xs"
              >
                {cat}
              </Link>
            ))}
          </div>

          <Link to="/catalogo" className="btn-primary py-3 px-8 rounded-xl font-bold inline-flex items-center gap-2 shadow-md shadow-brand-500/20">
            <span>Explorar catálogo</span>
            <ChevronRight size={18} />
          </Link>
        </div>
      </div>
    )
  }

  const subtotal = total()
  const deliveryEstimate = 12

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="section-title mb-8">Tu carrito</h1>
      <div className="flex flex-col lg:flex-row gap-8">
        {/* Items */}
        <div className="flex-1 space-y-3">
          {items.map((item) => (
            <div key={item.key} className="card p-4 flex gap-4">
              <div className="w-20 h-20 bg-gradient-to-br from-brand-50 to-rose-50 rounded-xl overflow-hidden shrink-0 flex items-center justify-center">
                {item.product.image ? (
                  <img src={item.product.image} alt={item.product.name} className="w-full h-full object-cover" />
                ) : (
                  <Cake size={28} className="text-brand-400" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-gray-900 text-sm">{item.product.name}</h3>
                {item.size && <p className="text-xs text-gray-500 mt-0.5">Tamaño: {item.size}</p>}
                {item.customization && (
                  <p className="text-xs text-gray-500 mt-0.5 truncate">"{item.customization}"</p>
                )}
                <div className="flex items-center gap-3 mt-3">
                  <div className="flex items-center gap-2 border border-gray-200 rounded-lg px-2 py-1">
                    <button
                      onClick={() => updateQuantity(item.key, item.quantity - 1)}
                      className="text-gray-400 hover:text-gray-700"
                    >
                      <Minus size={14} />
                    </button>
                    <span className="w-5 text-center text-sm font-medium">{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(item.key, item.quantity + 1)}
                      className="text-gray-400 hover:text-gray-700"
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                  <span className="font-bold text-gray-900 text-sm ml-auto">
                    S/ {(item.product.price * item.quantity).toFixed(2)}
                  </span>
                  <button
                    onClick={() => removeItem(item.key)}
                    className="text-gray-300 hover:text-red-500 transition-colors"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="w-full lg:w-72 shrink-0">
          <div className="card p-5 sticky top-24">
            <h2 className="font-bold text-gray-900 mb-4">Resumen</h2>
            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between text-gray-600">
                <span>Subtotal</span>
                <span>S/ {subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-gray-400">
                <span>Delivery (estimado)</span>
                <span>S/ {deliveryEstimate}.00</span>
              </div>
              <div className="border-t border-gray-100 pt-3 flex justify-between font-bold text-gray-900 text-base">
                <span>Total estimado</span>
                <span>S/ {(subtotal + deliveryEstimate).toFixed(2)}</span>
              </div>
            </div>
            <Link to="/checkout" className="btn-primary w-full mt-5 btn-lg justify-center">
              Proceder al pago
              <ChevronRight size={18} />
            </Link>
            <p className="text-xs text-gray-400 text-center mt-3">
              El costo exacto de delivery se calcula en el checkout.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
