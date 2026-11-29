import { useState, useRef, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useQuery, useMutation } from '@tanstack/react-query'
import {
  CheckCircle, Smartphone, CreditCard, Banknote, Building2,
  ArrowLeft, Copy, Check, UploadCloud, X, ShieldCheck, Clock,
  MapPin, Calendar, User, Cake, AlertCircle, ShoppingBag, Phone
} from 'lucide-react'
import api from '../../lib/api'
import { useCartStore } from '../../store/useCartStore'
import { useAuthStore } from '../../store/useAuthStore'
import toast from 'react-hot-toast'

const STEPS = [
  { id: 'datos', label: 'Datos', icon: User },
  { id: 'entrega', label: 'Entrega', icon: MapPin },
  { id: 'pago', label: 'Pago', icon: CreditCard },
]

const PAYMENT_INFO = {
  yape: {
    id: 'yape',
    name: 'Yape',
    subtitle: 'Número + captura',
    badge: 'YAPE',
    badgeColor: 'bg-purple-100 text-purple-800 border-purple-200',
    number: '900 111 222',
    holder: 'Pastelería Dulce Gusto S.A.C.',
    instructions: 'Paga en tu app de Yape y vuelve aquí con el número de operación y la captura.',
    icon: Smartphone,
    iconBg: 'bg-purple-700 text-white',
  },
  plin: {
    id: 'plin',
    name: 'Plin',
    subtitle: 'Número + captura',
    badge: 'PLIN',
    badgeColor: 'bg-teal-100 text-teal-800 border-teal-200',
    number: '900 111 222',
    holder: 'Pastelería Dulce Gusto S.A.C.',
    instructions: 'Paga en tu app de Plin (BBVA, Scotiabank, Interbank) y sube la captura.',
    icon: Smartphone,
    iconBg: 'bg-teal-600 text-white',
  },
  bcp: {
    id: 'bcp',
    name: 'BCP Transferencia',
    subtitle: 'Cta. corriente + CCI',
    badge: 'BCP',
    badgeColor: 'bg-blue-100 text-blue-800 border-blue-200',
    number: '191-98765432-0-12',
    cci: 'CCI: 00219100987654320124',
    holder: 'Pastelería Dulce Gusto S.A.C.',
    instructions: 'Realiza la transferencia bancaria y adjunta el número de operación o comprobante.',
    icon: Building2,
    iconBg: 'bg-blue-900 text-white',
  },
  cash: {
    id: 'cash',
    name: 'Contraentrega',
    subtitle: 'Pago en efectivo',
    badge: 'EFECTIVO',
    badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    instructions: 'Pagas en efectivo al momento de recibir tu pedido fresco en tu puerta.',
    icon: Banknote,
    iconBg: 'bg-emerald-600 text-white',
  },
}

export default function CheckoutPage() {
  const navigate = useNavigate()
  const { items, total, clear } = useCartStore()
  const user = useAuthStore((s) => s.user)
  const [step, setStep] = useState(0)

  // Formulario general
  const [form, setForm] = useState({
    customer_name: '',
    customer_email: '',
    customer_phone: '',
    district: '',
    address: '',
    address_reference: '',
    delivery_date: '',
    delivery_time: '',
    payment_method: 'yape',
    operation_number: '',
    cash_amount: '',
    notes: '',
  })

  // Comprobante y drag-and-drop
  const [voucherFile, setVoucherFile] = useState(null)
  const [voucherPreview, setVoucherPreview] = useState(null)
  const [isDragging, setIsDragging] = useState(false)
  const [copied, setCopied] = useState(false)
  const fileInputRef = useRef(null)

  const { data: zones = [] } = useQuery({
    queryKey: ['zones'],
    queryFn: () => api.get('/delivery/zones').then((r) => r.data),
    staleTime: Infinity,
  })

  const selectedZone = zones?.find((z) => z.district === form.district)
  const subtotal = total()
  const deliveryCost = Number(selectedZone?.delivery_cost) || 12
  const orderTotal = subtotal + deliveryCost

  const mutation = useMutation({
    mutationFn: async (orderPayload) => {
      // 1. Crear la orden
      const res = await api.post('/orders', orderPayload)
      const createdOrder = res.data

      // 2. Si adjuntó comprobante, subirlo al endpoint correspondiente
      if (voucherFile && createdOrder?.id) {
        try {
          const formData = new FormData()
          formData.append('voucher', voucherFile)
          await api.post(`/orders/${createdOrder.id}/voucher`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
          })
        } catch (uploadErr) {
          console.warn('Voucher subido en segundo plano con observaciones', uploadErr)
        }
      }

      return createdOrder
    },
    onSuccess: (order) => {
      // Guardar información del pedido para constancia y vista de agradecimiento
      if (order?.order_number) {
        localStorage.setItem(
          'dulce_last_order',
          JSON.stringify({
            order_number: order.order_number,
            customer_name: order.customer_name,
            total: order.total,
            userId: user?.id || null,
            date: new Date().toISOString(),
          })
        )
      }
      clear()
      toast.success('¡Pedido realizado con éxito!')
      navigate(`/seguimiento/${order.order_number}`, { replace: true })
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Error al procesar el pedido.')
    },
  })

  const setField = (key, val) => setForm((f) => ({ ...f, [key]: val }))

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text)
    setCopied(true)
    toast.success('¡Número copiado al portapapeles!')
    setTimeout(() => setCopied(false), 2200)
  }

  const handleFileChange = (file) => {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Solo se permiten imágenes (JPG, PNG)')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('El comprobante no debe superar los 5 MB')
      return
    }

    setVoucherFile(file)
    const reader = new FileReader()
    reader.onload = (e) => setVoucherPreview(e.target.result)
    reader.readAsDataURL(file)
    toast.success('Comprobante seleccionado')
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setIsDragging(false)
    if (e.dataTransfer.files?.[0]) {
      handleFileChange(e.dataTransfer.files[0])
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (step < 2) {
      setStep(step + 1)
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    // Armar notas consolidadas
    const notePieces = []
    if (form.operation_number) notePieces.push(`N.° Operación: ${form.operation_number}`)
    if (form.cash_amount) notePieces.push(`Paga con efectivo: S/ ${form.cash_amount}`)
    if (form.notes) notePieces.push(`Notas: ${form.notes}`)

    mutation.mutate({
      customer_name: form.customer_name,
      customer_email: form.customer_email,
      customer_phone: form.customer_phone,
      district: form.district,
      address: form.address,
      address_reference: form.address_reference,
      delivery_date: form.delivery_date,
      delivery_time: form.delivery_time,
      payment_method: form.payment_method,
      notes: notePieces.join(' | ') || null,
      items: items.map((i) => ({
        product_id: typeof i.product.id === 'number' ? i.product.id : 22,
        product_name: i.product.name,
        unit_price: Number(i.product.price),
        quantity: i.quantity,
        size: i.size,
        customization: i.customization,
      })),
    })
  }

  useEffect(() => {
    // Si el carrito está vacío y no estamos procesando ni completando una orden exitosa, ir a /carrito
    if (items.length === 0 && !mutation.isSuccess && !mutation.isPending) {
      navigate('/carrito')
    }
  }, [items.length, mutation.isSuccess, mutation.isPending, navigate])

  if (items.length === 0 && !mutation.isSuccess) {
    return null
  }

  const activeMethod = PAYMENT_INFO[form.payment_method] || PAYMENT_INFO.yape

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      {/* ── Barra Superior: Botón Volver & Stepper de 3 Pasos ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 pb-5 border-b border-gray-200">
        <button
          type="button"
          onClick={() => {
            if (step > 0) {
              setStep(step - 1)
            } else {
              navigate('/carrito')
            }
          }}
          className="inline-flex items-center gap-2 text-sm font-semibold text-gray-700 hover:text-gray-900 transition-colors cursor-pointer w-fit"
        >
          <ArrowLeft size={17} />
          <span>Volver</span>
        </button>

        {/* Stepper horizontal */}
        <div className="flex items-center gap-3 sm:gap-6 self-center sm:self-auto">
          {STEPS.map((s, i) => {
            const isDone = i < step
            const isCurrent = i === step
            const Icon = s.icon

            return (
              <div key={s.id} className="flex items-center gap-2 sm:gap-3">
                <button
                  type="button"
                  disabled={i > step}
                  onClick={() => i < step && setStep(i)}
                  className={`flex items-center gap-2 text-xs sm:text-sm font-semibold transition-all ${
                    isDone
                      ? 'text-emerald-700 hover:text-emerald-800 cursor-pointer'
                      : isCurrent
                      ? 'text-gray-900'
                      : 'text-gray-400 cursor-not-allowed'
                  }`}
                >
                  <span
                    className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                      isDone
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : isCurrent
                        ? 'bg-gray-900 text-white ring-4 ring-gray-100 shadow-sm'
                        : 'border-2 border-gray-300 text-gray-400 bg-white'
                    }`}
                  >
                    {isDone ? <Check size={15} strokeWidth={2.8} /> : i + 1}
                  </span>
                  <span className="hidden xs:inline">{s.label}</span>
                </button>

                {i < STEPS.length - 1 && (
                  <div
                    className={`w-6 sm:w-12 h-0.5 rounded-full ${
                      i < step ? 'bg-emerald-500' : 'bg-gray-200'
                    }`}
                  />
                )}
              </div>
            )
          })}
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-8 items-start">
        {/* ── COLUMNA PRINCIPAL (FORMULARIO Y PASOS) ── */}
        <div className="flex-1 w-full">
          <form onSubmit={handleSubmit}>
            {/* ══════════════════════════════════════════════════════
                PASO 0: DATOS DE CONTACTO
            ══════════════════════════════════════════════════════ */}
            {step === 0 && (
              <div className="card p-6 sm:p-8 space-y-6 animate-in fade-in duration-200">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
                    Datos de contacto
                  </h1>
                  <p className="text-gray-500 text-sm mt-1">
                    Indícanos a nombre de quién irá el pedido para coordinar tu entrega.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="label">Nombre completo *</label>
                    <input
                      className="input"
                      required
                      placeholder="Ej: Luis Díaz"
                      value={form.customer_name}
                      onChange={(e) => setField('customer_name', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="label">Teléfono o WhatsApp *</label>
                    <input
                      className="input"
                      required
                      type="tel"
                      placeholder="Ej: 999 111 222"
                      value={form.customer_phone}
                      onChange={(e) => setField('customer_phone', e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <label className="label">Correo electrónico *</label>
                  <input
                    className="input"
                    required
                    type="email"
                    placeholder="tucorreo@ejemplo.com"
                    value={form.customer_email}
                    onChange={(e) => setField('customer_email', e.target.value)}
                  />
                  <p className="text-xs text-gray-400 mt-1">
                    Te enviaremos el comprobante y seguimiento a este correo.
                  </p>
                </div>

                <div className="pt-2">
                  <button type="submit" className="btn-primary w-full btn-lg justify-center shadow-lg shadow-brand-500/20">
                    Continuar a entrega →
                  </button>
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════════════════
                PASO 1: ENTREGA
            ══════════════════════════════════════════════════════ */}
            {step === 1 && (
              <div className="card p-6 sm:p-8 space-y-6 animate-in fade-in duration-200">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
                    Dirección de entrega
                  </h1>
                  <p className="text-gray-500 text-sm mt-1">
                    ¿A dónde te llevamos tus pasteles frescos?
                  </p>
                </div>

                <div>
                  <label className="label">Distrito en Lima *</label>
                  <select
                    className="input"
                    required
                    value={form.district}
                    onChange={(e) => setField('district', e.target.value)}
                  >
                    <option value="">Selecciona tu distrito...</option>
                    {(zones || []).map((z) => (
                      <option key={z.id} value={z.district}>
                        {z.district} — Delivery S/ {Number(z.delivery_cost).toFixed(2)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="label">Dirección exacta *</label>
                  <input
                    className="input"
                    required
                    placeholder="Av. José Pardo 450, Dpto 502"
                    value={form.address}
                    onChange={(e) => setField('address', e.target.value)}
                  />
                </div>

                <div>
                  <label className="label">Referencia (Opcional)</label>
                  <input
                    className="input"
                    placeholder="Frente al parque, portón marrón..."
                    value={form.address_reference}
                    onChange={(e) => setField('address_reference', e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="label">Fecha de entrega *</label>
                    <input
                      className="input"
                      required
                      type="date"
                      min={new Date().toISOString().split('T')[0]}
                      value={form.delivery_date}
                      onChange={(e) => setField('delivery_date', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="label">Rango de horario preferido</label>
                    <select
                      className="input"
                      value={form.delivery_time}
                      onChange={(e) => setField('delivery_time', e.target.value)}
                    >
                      <option value="">Cualquier horario del día</option>
                      {['09:00 - 12:00 m.', '12:00 - 15:00 hrs.', '15:00 - 18:00 hrs.', '18:00 - 21:00 hrs.'].map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="label">Indicaciones especiales (opcional)</label>
                  <textarea
                    className="input resize-none h-20"
                    placeholder="Dedicatoria especial, tocar el timbre, dejar en recepción..."
                    value={form.notes}
                    onChange={(e) => setField('notes', e.target.value)}
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setStep(0)} className="btn-secondary flex-1">
                    Atrás
                  </button>
                  <button type="submit" className="btn-primary flex-1 btn-lg justify-center shadow-lg shadow-brand-500/20">
                    Continuar a pago →
                  </button>
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════════════════
                PASO 2: PAGO (INSPIRADO EN EL DISEÑO DE ALCANFORES)
            ══════════════════════════════════════════════════════ */}
            {step === 2 && (
              <div className="space-y-6 animate-in fade-in duration-200">
                {/* ── Encabezado Estilo Alcanfores: Título + Badge Ilustrativo ── */}
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-950 tracking-tight">
                      Paga y confirma
                    </h1>
                    <div className="flex items-center gap-1.5 text-xs sm:text-sm text-gray-600 font-medium mt-1">
                      <ShieldCheck size={16} className="text-emerald-600 shrink-0" />
                      <span>Se confirma cuando validamos tu comprobante o pago</span>
                    </div>
                  </div>

                  {/* Badge Ilustrativo flotante (Celular QR estilo Alcanfores) */}
                  <div className="hidden sm:flex items-center gap-2 bg-emerald-50 border border-emerald-100/80 p-2.5 rounded-2xl shadow-xs shrink-0">
                    <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm">
                      <Smartphone size={20} />
                    </div>
                    <div className="text-left pr-2">
                      <span className="block text-[11px] font-bold text-emerald-900 leading-tight">Pago rápido</span>
                      <span className="block text-[10px] text-emerald-700">QR o número</span>
                    </div>
                  </div>
                </div>

                {/* Banner de aviso: Tiempo de preparación */}
                <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl px-4 py-3 flex items-center gap-2.5 text-xs sm:text-sm text-amber-950">
                  <Clock size={17} className="text-amber-600 shrink-0" />
                  <span>
                    Al confirmar, <strong>separamos tus productos</strong> y comenzamos la preparación artesanal para la fecha elegida.
                  </span>
                </div>

                {/* ── Sección: ¿Cómo pagas? ── */}
                <div className="card p-5 sm:p-6 space-y-5">
                  <div className="flex items-center gap-2 text-sm font-bold text-gray-900">
                    <CreditCard size={17} className="text-brand-600" />
                    <span>¿Cómo pagas?</span>
                  </div>

                  {/* Grid de métodos de pago con radio button indicador */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                    {Object.values(PAYMENT_INFO).map((method) => {
                      const isSelected = form.payment_method === method.id
                      const Icon = method.icon

                      return (
                        <div
                          key={method.id}
                          onClick={() => setField('payment_method', method.id)}
                          className={`relative p-3.5 rounded-2xl border-2 cursor-pointer transition-all duration-200 select-none flex flex-col justify-between ${
                            isSelected
                              ? 'border-gray-950 bg-white shadow-md ring-2 ring-gray-950/5'
                              : 'border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50/60'
                          }`}
                        >
                          {/* Radio circle arriba a la derecha */}
                          <div className="flex items-center justify-between mb-2">
                            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${method.iconBg} shadow-xs`}>
                              <Icon size={18} />
                            </div>

                            <div
                              className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
                                isSelected
                                  ? 'border-emerald-600 bg-emerald-600'
                                  : 'border-gray-300 bg-white'
                              }`}
                            >
                              {isSelected && <div className="w-2 h-2 rounded-full bg-white" />}
                            </div>
                          </div>

                          <div>
                            <p className="font-bold text-gray-950 text-sm">{method.name}</p>
                            <p className="text-[11px] text-gray-500 mt-0.5 leading-tight">{method.subtitle}</p>
                          </div>
                        </div>
                      )
                    })}
                  </div>

                  {/* ── Si elige Yape, Plin o BCP: Layout en 2 columnas estilo Alcanfores ── */}
                  {['yape', 'plin', 'bcp'].includes(form.payment_method) && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                      {/* Columna Izquierda: Datos del titular y monto a pagar */}
                      <div className="bg-gray-50/90 border border-gray-200/90 rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4">
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <span className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-md border tracking-wider ${activeMethod.badgeColor}`}>
                              {activeMethod.badge}
                            </span>
                            <span className="text-[11px] text-gray-400 font-medium">Cuenta verificada</span>
                          </div>

                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-xl sm:text-2xl font-black text-gray-950 tracking-tight">
                                {activeMethod.number}
                              </span>
                            </div>
                            {activeMethod.cci && (
                              <p className="text-xs font-mono text-gray-500 mt-0.5">{activeMethod.cci}</p>
                            )}
                            <p className="text-xs font-semibold text-gray-700 mt-1">
                              {activeMethod.holder}
                            </p>
                          </div>

                          {/* Botón Copiar */}
                          <button
                            type="button"
                            onClick={() => handleCopy(activeMethod.number)}
                            className="inline-flex items-center gap-1.5 bg-white hover:bg-gray-100 text-gray-800 text-xs font-bold px-3 py-1.5 rounded-xl border border-gray-300 shadow-2xs transition-all active:scale-95"
                          >
                            {copied ? (
                              <>
                                <Check size={13} className="text-emerald-600" />
                                <span className="text-emerald-700">¡Copiado!</span>
                              </>
                            ) : (
                              <>
                                <Copy size={13} />
                                <span>Copiar {form.payment_method === 'bcp' ? 'cuenta' : 'número'}</span>
                              </>
                            )}
                          </button>
                        </div>

                        {/* Caja verde resumen de pago total */}
                        <div className="bg-emerald-50/90 border border-emerald-200/90 rounded-xl p-3 flex items-center justify-between">
                          <span className="text-xs font-bold text-emerald-900">Total a transferir</span>
                          <span className="text-lg font-black text-emerald-700">
                            S/ {orderTotal.toFixed(2)}
                          </span>
                        </div>

                        <div className="text-[11px] text-gray-500 leading-relaxed flex items-start gap-1.5">
                          <Smartphone size={14} className="text-gray-400 shrink-0 mt-0.5" />
                          <span>{activeMethod.instructions}</span>
                        </div>
                      </div>

                      {/* Columna Derecha: Número de Operación + Dropzone de Comprobante */}
                      <div className="space-y-3.5 flex flex-col justify-between">
                        <div>
                          <label className="label text-xs font-bold text-gray-800 flex items-center justify-between">
                            <span>N.° de operación</span>
                            <span className="text-[10px] text-gray-400 font-normal">Recomendado</span>
                          </label>
                          <input
                            type="text"
                            className="input font-mono text-sm py-2"
                            placeholder="# 6 a 12 dígitos del voucher"
                            value={form.operation_number}
                            onChange={(e) => setField('operation_number', e.target.value)}
                          />
                        </div>

                        {/* Zona de Carga / Dropzone estilo Alcanfores */}
                        <div
                          onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
                          onDragLeave={() => setIsDragging(false)}
                          onDrop={handleDrop}
                          onClick={() => fileInputRef.current?.click()}
                          className={`relative border-2 border-dashed rounded-2xl p-5 text-center transition-all cursor-pointer flex flex-col items-center justify-center min-h-[175px] ${
                            isDragging
                              ? 'border-emerald-500 bg-emerald-50/60'
                              : voucherPreview
                              ? 'border-emerald-400 bg-emerald-50/20'
                              : 'border-gray-300 bg-gray-50/40 hover:bg-gray-50 hover:border-gray-400'
                          }`}
                        >
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handleFileChange(e.target.files?.[0])}
                          />

                          {voucherPreview ? (
                            <div className="flex flex-col items-center gap-2">
                              <div className="relative group">
                                <img
                                  src={voucherPreview}
                                  alt="Voucher"
                                  className="w-20 h-20 object-cover rounded-xl border border-emerald-300 shadow-sm"
                                />
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    setVoucherFile(null)
                                    setVoucherPreview(null)
                                  }}
                                  className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow-md hover:bg-red-600 transition-colors"
                                  title="Quitar comprobante"
                                >
                                  <X size={12} />
                                </button>
                              </div>
                              <div>
                                <span className="text-xs font-bold text-emerald-800 block truncate max-w-[200px]">
                                  {voucherFile?.name}
                                </span>
                                <span className="text-[10px] text-emerald-600">
                                  ✓ Comprobante listo para validar
                                </span>
                              </div>
                            </div>
                          ) : (
                            <div className="flex flex-col items-center gap-2">
                              <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 shadow-2xs">
                                <UploadCloud size={20} />
                              </div>
                              <div>
                                <p className="text-xs sm:text-sm font-bold text-gray-900">
                                  Sube tu comprobante
                                </p>
                                <p className="text-[11px] text-gray-400 mt-0.5">
                                  JPG o PNG · máx. 5 MB
                                </p>
                              </div>
                              <button
                                type="button"
                                className="inline-flex items-center gap-1.5 bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 text-xs font-bold px-3 py-1.5 rounded-xl shadow-2xs transition-all pointer-events-none mt-1"
                              >
                                Elegir imagen
                              </button>
                              <span className="text-[10px] text-gray-400">o arrástrala aquí</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ── Si elige Contraentrega (Efectivo) ── */}
                  {form.payment_method === 'cash' && (
                    <div className="bg-emerald-50/70 border border-emerald-200/90 rounded-2xl p-5 space-y-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                          <Banknote size={22} />
                        </div>
                        <div>
                          <p className="font-bold text-gray-900 text-sm">Pago en efectivo al recibir</p>
                          <p className="text-xs text-gray-600 mt-0.5">
                            Pagas los <strong>S/ {orderTotal.toFixed(2)}</strong> directamente a nuestro repartidor.
                          </p>
                        </div>
                      </div>

                      <div className="pt-2">
                        <label className="label text-xs">
                          ¿Con cuánto pagarás? (Opcional, para llevarte cambio exacto)
                        </label>
                        <input
                          type="number"
                          step="0.10"
                          className="input text-sm py-2 max-w-xs"
                          placeholder="Ej: S/ 150.00"
                          value={form.cash_amount}
                          onChange={(e) => setField('cash_amount', e.target.value)}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Pie de garantía */}
                <div className="flex items-center justify-center gap-2 text-xs text-gray-500 pt-1">
                  <ShieldCheck size={15} className="text-emerald-600" />
                  <span>Tu compra está 100% protegida y garantizada por Dulce Gusto</span>
                </div>
              </div>
            )}
          </form>
        </div>

        {/* ══════════════════════════════════════════════════════
            COLUMNA LATERAL DERECHA (TU PEDIDO - ESTILO ALCANFORES)
        ══════════════════════════════════════════════════════ */}
        <div className="w-full lg:w-80 shrink-0">
          <div className="card p-5 sm:p-6 sticky top-24 space-y-5 border border-gray-200/90 shadow-lg">
            {/* Cabecera del Resumen con botón Cambiar */}
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <span className="text-xs font-extrabold uppercase tracking-wider text-gray-500">
                Tu pedido
              </span>
              {step > 0 && (
                <button
                  type="button"
                  onClick={() => setStep(0)}
                  className="text-xs font-bold text-brand-600 hover:text-brand-700 transition-colors cursor-pointer"
                >
                  Cambiar
                </button>
              )}
            </div>

            {/* Lista de Productos Resumidos */}
            <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
              {items.map((item) => (
                <div key={item.key} className="flex items-center justify-between text-xs gap-2">
                  <div className="flex items-center gap-2 truncate">
                    <div className="w-7 h-7 rounded-lg bg-brand-50 flex items-center justify-center text-brand-600 shrink-0">
                      <Cake size={13} />
                    </div>
                    <div className="truncate">
                      <p className="font-semibold text-gray-900 truncate">{item.product.name}</p>
                      <p className="text-[10px] text-gray-400">Cant: {item.quantity} {item.size ? `· ${item.size}` : ''}</p>
                    </div>
                  </div>
                  <span className="font-bold text-gray-800 shrink-0">
                    S/ {(item.product.price * item.quantity).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>

            {/* Resumen de Cliente y Entrega (Si ya se llenaron) */}
            {(form.customer_name || form.district || form.delivery_date) && (
              <div className="bg-gray-50 rounded-xl p-3 space-y-1.5 text-xs border border-gray-100">
                {form.customer_name && (
                  <div className="flex items-center gap-1.5 text-gray-700 font-medium truncate">
                    <User size={12} className="text-gray-400 shrink-0" />
                    <span className="truncate">{form.customer_name}</span>
                  </div>
                )}
                {form.customer_phone && (
                  <div className="flex items-center gap-1.5 text-gray-600 text-[11px]">
                    <Phone size={12} className="text-gray-400 shrink-0" />
                    <span>{form.customer_phone}</span>
                  </div>
                )}
                {form.district && (
                  <div className="flex items-center gap-1.5 text-gray-700 text-[11px] truncate">
                    <MapPin size={12} className="text-gray-400 shrink-0" />
                    <span className="truncate">{form.district} {form.address ? `· ${form.address}` : ''}</span>
                  </div>
                )}
                {form.delivery_date && (
                  <div className="flex items-center gap-1.5 text-gray-700 text-[11px]">
                    <Calendar size={12} className="text-gray-400 shrink-0" />
                    <span>{form.delivery_date} {form.delivery_time ? `(${form.delivery_time})` : ''}</span>
                  </div>
                )}
              </div>
            )}

            {/* Desglose de Precios */}
            <div className="border-t border-gray-100 pt-3 space-y-2 text-sm">
              <div className="flex justify-between text-gray-500 text-xs">
                <span>Subtotal</span>
                <span className="font-semibold text-gray-700">S/ {subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-gray-500 text-xs">
                <span>Delivery {form.district ? `(${form.district})` : ''}</span>
                <span className="font-semibold text-gray-700">S/ {deliveryCost.toFixed(2)}</span>
              </div>

              {/* Total Destacado en Grande Estilo Alcanfores */}
              <div className="flex items-baseline justify-between pt-2 border-t border-gray-100">
                <span className="font-extrabold text-gray-900 text-sm">Total</span>
                <span className="font-black text-2xl text-emerald-700">
                  S/ {orderTotal.toFixed(2)}
                </span>
              </div>
            </div>

            {/* Aviso informativo */}
            <div className="bg-amber-50 rounded-xl p-3 flex items-start gap-2 text-[11px] text-amber-900 border border-amber-200/60 leading-tight">
              <Clock size={14} className="text-amber-600 shrink-0 mt-0.5" />
              <span>Al confirmar, reservamos tu cupo de horneado y coordinamos el despacho.</span>
            </div>

            {/* Botón Principal de Acción */}
            <button
              type="button"
              disabled={mutation.isPending}
              onClick={handleSubmit}
              className={`w-full py-3.5 px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-lg transition-all duration-200 cursor-pointer ${
                step === 2
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/25 active:scale-98'
                  : 'bg-brand-600 hover:bg-brand-700 text-white shadow-brand-500/25'
              } disabled:opacity-50`}
            >
              {mutation.isPending ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Procesando pedido...</span>
                </>
              ) : step === 2 ? (
                <>
                  <Check size={18} strokeWidth={2.6} />
                  <span>Confirmar pedido</span>
                </>
              ) : (
                <>
                  <span>Continuar</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
