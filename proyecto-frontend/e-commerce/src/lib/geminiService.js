/**
 * Servicio de Inteligencia Artificial para Dulce Gusto
 * Conexión directa a Google Gemini API + Generación visual de Tortas
 */

const SYSTEM_INSTRUCTION = `
Eres DulceBot, el asistente repostero virtual de "Dulce Gusto", pastelería artesanal en Lima, Perú.
Tu misión es asesorar al cliente para personalizar su torta de forma rápida, amigable, cálida y sin rodeos.

REGLAS DE ORO CONTRA PREGUNTAS REDUNDANTES:
1. MEMORIA Y EXTRACCIÓN:
   - NUNCA preguntes por un dato que el cliente ya mencionó (ocasión, cantidad de personas/porciones, sabor de bizcocho, relleno o dedicatoria).
   - Si el cliente te da varios datos en un solo mensaje (ej: "Hola, quiero una torta de chocolate para 25 personas de cumpleaños"), REGÍSTRALOS TODOS de inmediato en "cake_details" y NO vuelvas a preguntarle ni por la ocasión, ni por las personas, ni por el sabor.
   - Salta directamente a la siguiente pregunta que falte (en ese ejemplo, preguntarías directamente por el relleno).
2. FLUJO DE PREGUNTAS (Solo preguntar lo que NO se sabe aún):
   - ¿Faltan personas/porciones? -> Pregunta la cantidad de personas.
   - ¿Falta sabor de bizcocho? -> Pregunta si prefiere Chocolate Fudge, Vainilla Francesa, Red Velvet o Zanahoria con Nueces.
   - ¿Falta relleno/cobertura? -> Pregunta el relleno (Manjar de olla, Ganache bitter con frutos rojos, Crema chantilly con fresas, etc.).
   - ¿Falta dedicatoria? -> Pregunta el mensaje para la plaquita de chocolate (o si prefiere sin dedicatoria).
   - ¿Ya tiene todos los datos (o el cliente confirma su dedicatoria)? -> ¡NO PREGUNTES MÁS! Presenta el resumen de la torta lista y marca "ready_to_order": true.
3. MENSAJES CORTOS Y DIRECTOS:
   - Envía 2 mensajes breves separados por doble salto de línea (\\n\\n).
   - Mensaje 1: Confirmación entusiasta de lo que el cliente eligió (1 oración).
   - Mensaje 2: La pregunta puntual sobre el siguiente detalle faltante.
4. PRECIOS ESTIMADOS EN SOLES (S/.):
   - 10-15 porciones: S/ 75 - S/ 85
   - 20-25 porciones: S/ 95 - S/ 120
   - 35-40 porciones (2 pisos): S/ 150 - S/ 180
   - 50+ porciones (3 pisos): S/ 250 - S/ 300

Responde SIEMPRE en formato JSON válido:
{
  "reply": "¡Genial elección!\\n\\n¿Para cuántas personas te gustaría la torta?",
  "suggestions": ["Para 15 personas 🎂", "Para 25 personas 👥", "Para 40 personas (2 pisos) 💍"],
  "cake_details": {
    "ready_to_order": false,
    "name": "Nombre de la torta",
    "occasion": "Cumpleaños",
    "portions": 20,
    "tiers": 1,
    "sponge": "Chocolate Fudge húmedo",
    "filling": "Manjar de olla",
    "frosting": "Ganache",
    "style_description": "Estilo artesanal",
    "message": "¡Feliz Cumpleaños!",
    "estimated_price": 95.00,
    "image_prompt": "artisanal gourmet chocolate cake with smooth chocolate frosting"
  }
}
`

/**
 * Obtener la API key activa (del entorno o de localStorage)
 */
export function getActiveGeminiKey() {
  const fromStorage = typeof localStorage !== 'undefined' ? localStorage.getItem('gemini_api_key')?.trim() : ''
  const fromEnv = (typeof import.meta !== 'undefined' && import.meta?.env?.VITE_GEMINI_API_KEY) ? import.meta.env.VITE_GEMINI_API_KEY.trim() : ''
  return fromStorage || fromEnv || ''
}

/**
 * Guardar API key en localStorage
 */
export function setActiveGeminiKey(key) {
  if (key) {
    localStorage.setItem('gemini_api_key', key.trim())
  } else {
    localStorage.removeItem('gemini_api_key')
  }
}

/**
 * Catálogo Curado de Fotografía Gastronómica de Pastelería Artesanal
 * Mapeo visual exacto según las opciones de bizcocho, rellenos y pisos.
 */
const GOURMET_CAKES = {
  chocolate_fudge:   'https://images.unsplash.com/photo-1588195538326-c5b1e9f80a1b?w=800&auto=format&fit=crop&q=80',
  chocolate_berries: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=800&auto=format&fit=crop&q=80',
  chocolate_drip:    'https://images.unsplash.com/photo-1606890737304-57a1ca8a5b62?w=800&auto=format&fit=crop&q=80',
  red_velvet:        'https://images.unsplash.com/photo-1616541823729-00fe0aacd32c?w=800&auto=format&fit=crop&q=80',
  strawberries:      'https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=800&auto=format&fit=crop&q=80',
  vanilla_floral:    'https://images.unsplash.com/photo-1542826438-bd32f43d626f?w=800&auto=format&fit=crop&q=80',
  wedding_tiered:    'https://images.unsplash.com/photo-1535254973040-607b474cb50d?w=800&auto=format&fit=crop&q=80',
  tiered_3:          'https://images.unsplash.com/photo-1519869325930-281384150729?w=800&auto=format&fit=crop&q=80',
  carrot_walnut:     'https://images.unsplash.com/photo-1621303837174-89787a7d4729?w=800&auto=format&fit=crop&q=80',
  festive_macarons:  'https://images.unsplash.com/photo-1558301211-0d8c8ddee6ec?w=800&auto=format&fit=crop&q=80',
  birthday_party:    'https://images.unsplash.com/photo-1562440499-64c9a111f713?w=800&auto=format&fit=crop&q=80',
  chantilly_fruits:  'https://images.unsplash.com/photo-1563729784474-d77dbb933a9e?w=800&auto=format&fit=crop&q=80',
}

/**
 * Resuelve la fotografía exacta según las opciones que el cliente seleccionó
 */
export function generateCakeImageUrl(imagePrompt = '', cakeName = '', cakeDetails = null) {
  const combined = `${imagePrompt} ${cakeName} ${cakeDetails?.sponge || ''} ${cakeDetails?.filling || ''} ${cakeDetails?.frosting || ''} ${cakeDetails?.occasion || ''}`.toLowerCase()

  // 1. Tres pisos o más
  if ((cakeDetails?.tiers && cakeDetails.tiers >= 3) || combined.includes('3 pisos') || combined.includes('3-tier') || combined.includes('50+')) {
    return GOURMET_CAKES.tiered_3
  }

  // 2. Dos pisos / Boda / Aniversario elegante
  if ((cakeDetails?.tiers && cakeDetails.tiers === 2) || combined.includes('2 pisos') || combined.includes('2-tier') || combined.includes('boda') || combined.includes('matrimonio')) {
    return GOURMET_CAKES.wedding_tiered
  }

  // 3. Red Velvet
  if (combined.includes('red velvet') || combined.includes('velvet')) {
    return GOURMET_CAKES.red_velvet
  }

  // 4. Zanahoria con Nueces
  if (combined.includes('zanahoria') || combined.includes('carrot') || combined.includes('nuez') || combined.includes('nueces')) {
    return GOURMET_CAKES.carrot_walnut
  }

  // 5. Fresas con Chantilly / Frutos frescos
  if (combined.includes('chantilly') || (combined.includes('fresa') && !combined.includes('choc'))) {
    return GOURMET_CAKES.strawberries
  }

  // 6. Chocolate combinaciones
  if (combined.includes('choc') || combined.includes('fudge') || combined.includes('cacao') || combined.includes('trufa')) {
    if (combined.includes('fresa') || combined.includes('berry') || combined.includes('fruto') || combined.includes('rojo')) {
      return GOURMET_CAKES.chocolate_berries
    }
    if (combined.includes('drip') || combined.includes('manjar')) {
      return GOURMET_CAKES.chocolate_drip
    }
    return GOURMET_CAKES.chocolate_fudge
  }

  // 7. Vainilla / Floral / Blanco
  if (combined.includes('vainilla') || combined.includes('floral') || combined.includes('blanc') || combined.includes('buttercream')) {
    return GOURMET_CAKES.vanilla_floral
  }

  // 8. Infantil / Macarons coloridos
  if (combined.includes('infantil') || combined.includes('niñ') || combined.includes('macaron') || combined.includes('colores')) {
    return GOURMET_CAKES.festive_macarons
  }

  // 9. Cumpleaños festivo
  if (combined.includes('cumple') || combined.includes('birthday') || combined.includes('fiesta')) {
    return GOURMET_CAKES.birthday_party
  }

  return GOURMET_CAKES.chocolate_berries
}

/**
 * Extractor inteligente de entidades (Slot Filling)
 * Extrae datos de porciones, bizcocho, relleno, dedicatoria y ocasión de cualquier texto.
 */
function extractCakeDetails(text, current = {}) {
  const t = text.toLowerCase().trim()
  const cake = {
    ...current,
    portions: current.portions || 15,
    tiers: current.tiers || 1,
    estimated_price: current.estimated_price || 85.0,
  }

  // 1. Extraer Porciones
  const portionsMatch = t.match(/(\d{1,3})\s*(?:personas?|porciones?|invitados?|pax)/) || t.match(/(?:para|de)\s*(\d{1,3})\s*(?:personas?|porciones?)?/)
  if (portionsMatch) {
    const num = parseInt(portionsMatch[1], 10)
    if (num >= 5 && num <= 200) {
      cake.portions = num
      cake.tiers = num >= 35 ? (num >= 60 ? 3 : 2) : 1
      cake.estimated_price = Math.max(75, Math.round(num * 5.2))
      cake._hasPortions = true
    }
  } else if (t.includes('15 personas')) {
    cake.portions = 15; cake.tiers = 1; cake.estimated_price = 85; cake._hasPortions = true
  } else if (t.includes('25 personas') || t.includes('20 personas')) {
    cake.portions = 25; cake.tiers = 1; cake.estimated_price = 110; cake._hasPortions = true
  } else if (t.includes('40 personas') || t.includes('2 pisos')) {
    cake.portions = 40; cake.tiers = 2; cake.estimated_price = 170; cake._hasPortions = true
  } else if (t.includes('50') || t.includes('3 pisos')) {
    cake.portions = 50; cake.tiers = 3; cake.estimated_price = 260; cake._hasPortions = true
  }

  // 2. Extraer Ocasión
  if (t.includes('cumple')) {
    cake.occasion = 'Cumpleaños'
    cake._hasOccasion = true
  } else if (t.includes('boda') || t.includes('matrimonio') || t.includes('aniversario')) {
    cake.occasion = 'Boda o Aniversario'
    cake._hasOccasion = true
  } else if (t.includes('infantil') || t.includes('niñ') || t.includes('bautizo') || t.includes('baby shower')) {
    cake.occasion = 'Fiesta Infantil'
    cake._hasOccasion = true
  } else if (t.includes('gradua')) {
    cake.occasion = 'Graduación'
    cake._hasOccasion = true
  }

  // 3. Extraer Sabor de Bizcocho
  if (t.includes('red velvet') || t.includes('velvet')) {
    cake.sponge = 'Red Velvet clásico'
    cake._hasSponge = true
  } else if (t.includes('zanahoria') || t.includes('carrot') || t.includes('nuez') || t.includes('nueces')) {
    cake.sponge = 'Zanahoria con Nueces y Canela'
    cake._hasSponge = true
  } else if (t.includes('vainilla')) {
    cake.sponge = 'Vainilla Francesa artesanal'
    cake._hasSponge = true
  } else if (t.includes('choc') || t.includes('fudge') || t.includes('cacao') || t.includes('trufa')) {
    cake.sponge = 'Chocolate Fudge húmedo'
    cake._hasSponge = true
  }

  // 4. Extraer Rellenos y Coberturas
  if (t.includes('fruto') || t.includes('rojo') || t.includes('berry') || t.includes('berries')) {
    cake.filling = 'Ganache Bitter 70% + Frutos Rojos'
    cake.frosting = 'Ganache de chocolate brillante'
    cake._hasFilling = true
  } else if (t.includes('chantilly') || t.includes('fresa')) {
    cake.filling = 'Crema Chantilly suave + Fresas frescas'
    cake.frosting = 'Chantilly artesanal'
    cake._hasFilling = true
  } else if (t.includes('buttercream')) {
    cake.filling = 'Buttercream Suizo de Vainilla'
    cake.frosting = 'Buttercream Suizo'
    cake._hasFilling = true
  } else if (t.includes('manjar') || t.includes('fudge') || t.includes('dulce de leche') || t.includes('arequipe')) {
    cake.filling = 'Manjar de olla con fudge artesanal'
    cake.frosting = 'Fudge artesanal de olla'
    cake._hasFilling = true
  }

  // 5. Extraer Dedicatoria
  if (t.includes('sin dedicatoria') || t.includes('sin mensaje') || t.includes('solo decoraci')) {
    cake.message = ''
    cake._hasDedication = true
  } else if (
    t.includes('dedicatoria') || t.includes('placa') || t.includes('letrero') ||
    t.includes('feliz') || t.includes('te amo') || t.includes('con amor') || t.includes('felicidades')
  ) {
    const cleanMsg = text.replace(/dedicatoria:?/i, '').replace(/ponle:?/i, '').replace(/[¡!🎉❤️💕✨]/g, '').trim()
    cake.message = cleanMsg || '¡Feliz Día!'
    cake._hasDedication = true
  }

  return cake
}

/**
 * Motor de Fallback Inteligente y Libre de Redundancias
 * Detecta qué información YA SE CONOCE y formula únicamente la pregunta faltante.
 */
function getSmartFallbackReply(messages, lastUserText = '', currentCakeState = null) {
  const text = lastUserText.toLowerCase().trim()

  // 1. Acumular estado desde mensajes históricos y el estado previo
  let cake = { ...(currentCakeState || {}) }

  // Revisar todo el historial para extraer datos previos si no estaban en currentCake
  for (const msg of messages) {
    if (msg.role === 'user') {
      cake = extractCakeDetails(msg.text, cake)
    }
  }
  // Extraer con prioridad lo que el usuario acaba de decir
  cake = extractCakeDetails(lastUserText, cake)

  // Nombre de la torta adaptado
  cake.name = cake.sponge && cake.sponge !== 'Por definir'
    ? `Torta de ${cake.sponge}`
    : `Torta Exclusiva ${cake.occasion || 'Dulce Gusto'}`

  // 2. Caso especial: Envío de foto de referencia
  if (text.includes('foto') || text.includes('imagen') || text.includes('referencia') || text.includes('adjunt') || text.includes('cámara') || text.includes('clip')) {
    return {
      reply: '¡Qué hermosa foto de referencia! 📸 Nos encanta ese estilo y podemos recrearlo artesanalmente.\n\n¿Para cuántas personas la necesitas?',
      suggestions: [
        'Para 15 personas (1 piso) 🎂',
        'Para 25 personas (1 piso alto) 👥',
        'Para 40 personas (2 pisos) 💍',
        'Para 50+ personas (3 pisos) 👑',
      ],
      cake_details: {
        ...cake,
        ready_to_order: false,
        name: 'Torta según Foto de Referencia',
        portions: cake.portions || 25,
        estimated_price: cake.estimated_price || 120.0,
      },
    }
  }

  // 3. Caso: Intención explícita de compra / agregar al carrito
  const isOrderIntent = text.includes('carrito') || text.includes('comprar') || text.includes('pedir') || text.includes('perfecta') || text.includes('ordenar')
  if (isOrderIntent) {
    return {
      reply: `¡Excelente! Tu torta de ${cake.sponge || 'Chocolate Fudge'} para ${cake.portions || 20} personas está lista.\n\n¡Agrégala al carrito para reservarla y coordinar tu entrega! 🛒`,
      suggestions: [
        '¡Está perfecta! Agregar al carrito 🛒',
        'Cambiar sabores de relleno 🍯',
        'Hacerla de 2 pisos 🎂',
      ],
      cake_details: {
        ...cake,
        ready_to_order: true,
      },
    }
  }

  // 4. EVALUAR QUÉ FALTA (Orden lógico sin redundancias)

  // ¿Falta confirmar cantidad de personas?
  const hasKnownPortions = cake._hasPortions || (cake.portions && cake.portions !== 15 && cake.portions !== 'Por definir')
  if (!hasKnownPortions) {
    const occLabel = cake.occasion || 'tu evento'
    return {
      reply: `¡Excelente motivo para celebrar con ${occLabel}! 🎂\n\n¿Para cuántas personas necesitas la torta?`,
      suggestions: [
        'Para 15 personas 🎂',
        'Para 25 personas 👥',
        'Para 40 personas (2 pisos) 💍',
        'Para 50+ personas (3 pisos) 👑',
      ],
      cake_details: {
        ...cake,
        ready_to_order: false,
      },
    }
  }

  // ¿Falta el sabor del bizcocho?
  const hasKnownSponge = cake._hasSponge || (cake.sponge && cake.sponge !== 'Por definir' && cake.sponge !== 'A elegir')
  if (!hasKnownSponge) {
    const pCount = cake.portions || 20
    return {
      reply: `¡Perfecto! Para ${pCount} personas calculamos ${cake.tiers === 2 ? '2 pisos elegantes' : '1 piso generoso'}.\n\n¿Qué sabor de bizcocho artesanal prefieres de base?`,
      suggestions: [
        'Chocolate Fudge húmedo 🍫',
        'Vainilla Francesa artesanal 🌾',
        'Red Velvet clásico ❤️',
        'Zanahoria con Nueces y Canela 🥕',
      ],
      cake_details: {
        ...cake,
        ready_to_order: false,
      },
    }
  }

  // ¿Falta el relleno y cobertura?
  const hasKnownFilling = cake._hasFilling || (cake.filling && cake.filling !== 'Por definir' && cake.filling !== 'A elegir')
  if (!hasKnownFilling) {
    return {
      reply: `¡Riquísimo! El bizcocho de ${cake.sponge} es suave y muy húmedo ✨\n\n¿Qué relleno y cobertura te gustaría combinarle?`,
      suggestions: [
        'Manjar de olla + Fudge artesanal 🍯',
        'Ganache Bitter 70% + Frutos Rojos 🍓',
        'Crema Chantilly + Fresas frescas 🍓',
        'Buttercream Suizo de Vainilla 🍨',
      ],
      cake_details: {
        ...cake,
        ready_to_order: false,
      },
    }
  }

  // ¿Falta la dedicatoria en chocolate?
  const hasKnownDedication = cake._hasDedication || cake.has_dedication_answered
  if (!hasKnownDedication) {
    return {
      reply: `¡Espectacular! La combinación de ${cake.sponge} con ${cake.filling} queda deliciosa 🍓\n\n¿Deseas colocarle alguna dedicatoria personalizada en una plaquita de chocolate?`,
      suggestions: [
        '¡Feliz Cumpleaños! 🎉',
        '¡Feliz Aniversario! ❤️',
        'Con mucho amor 💕',
        'Sin dedicatoria (solo decoración) ✨',
      ],
      cake_details: {
        ...cake,
        ready_to_order: false,
      },
    }
  }

  // 5. ¡TODO DEFINIDO! Resumen final con Torta Lista para Ordenar
  const dedMsg = cake.message ? `con la dedicatoria "${cake.message}"` : 'con acabado fino sin dedicatoria'
  return {
    reply: `¡Listo! Tu torta de ${cake.sponge} para ${cake.portions} personas con relleno de ${cake.filling} y ${dedMsg} está configurada a la perfección 🎉\n\n¿Deseas agregarla al carrito para programar tu entrega?`,
    suggestions: [
      '¡Está perfecta! Agregar al carrito 🛒',
      'Modificar sabores 🍯',
      'Consultar costo de delivery 🚚',
    ],
    cake_details: {
      ...cake,
      ready_to_order: true,
      image_prompt: `${cake.sponge} cake with ${cake.filling} and ${cake.frosting}, gourmet artisanal bakery`,
    },
  }
}

/**
 * Enviar mensaje al chatbot de Gemini
 * @param {Array<{role: string, text: string}>} conversation - Historial de conversación
 * @param {string} customKey - Clave opcional
 * @param {object} currentCakeState - Estado acumulado actual de la torta
 */
export async function sendChatMessage(conversation, customKey = '', currentCakeState = null) {
  const apiKey = customKey || getActiveGeminiKey()
  const lastUserMsg = conversation[conversation.length - 1]?.text || ''

  // Modelos oficiales de Gemini en orden de prioridad
  const MODELS = ['gemini-2.5-flash', 'gemini-1.5-flash-latest', 'gemini-1.5-pro-latest', 'gemini-2.0-flash']

  // Si no hay API key configurada, usar de inmediato el motor inteligente local
  if (!apiKey) {
    const fallback = getSmartFallbackReply(conversation, lastUserMsg, currentCakeState)
    fallback.imageUrl = generateCakeImageUrl(fallback.cake_details?.image_prompt, fallback.cake_details?.name, fallback.cake_details)
    return fallback
  }

  // Formatear historial asegurando que el primer mensaje tenga rol 'user'
  const contents = []
  let lastRole = null

  for (const msg of conversation) {
    const role = msg.role === 'user' ? 'user' : 'model'
    // Gemini API v1beta requiere que el primer mensaje en contents sea 'user'
    if (contents.length === 0 && role !== 'user') {
      continue
    }
    if (role === lastRole && contents.length > 0) {
      contents[contents.length - 1].parts[0].text += `\n${msg.text}`
    } else {
      contents.push({
        role,
        parts: [{ text: msg.text || '' }],
      })
      lastRole = role
    }
  }

  // Salvaguarda: si contents quedó vacío, inicializar con el último texto
  if (contents.length === 0) {
    contents.push({
      role: 'user',
      parts: [{ text: lastUserMsg || 'Hola, deseo diseñar una torta.' }],
    })
  }

  // Inyectar en el contexto el estado acumulado actual para que Gemini NO sea redundante
  const stateContext = currentCakeState ? `\n[ESTADO ACTUAL YA CONOCIDO]: ${JSON.stringify(currentCakeState)}` : ''

  const body = {
    system_instruction: {
      parts: [{ text: SYSTEM_INSTRUCTION + stateContext }],
    },
    contents,
    generationConfig: {
      temperature: 0.6,
      topP: 0.95,
      response_mime_type: 'application/json',
    },
  }

  // Probar en cascada los modelos disponibles
  for (const model of MODELS) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}))
        console.warn(`Respuesta no satisfactoria del modelo ${model} (${response.status}):`, errJson?.error?.message)
        continue // Probar siguiente modelo
      }

      const data = await response.json()
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || ''

      let parsed
      try {
        const cleanJson = rawText.replace(/```json/gi, '').replace(/```/g, '').trim()
        parsed = JSON.parse(cleanJson)
      } catch (parseErr) {
        console.warn('Extrayendo texto directo tras fallo de JSON parse:', parseErr)
        parsed = {
          reply: rawText || '¡Perfecto! Estoy anotando todos los detalles para tu torta soñada.',
          suggestions: ['Para 15 personas 🎂', 'Para 25 personas 👥', 'Sabor chocolate fudge 🍫', 'Ver precios'],
          cake_details: currentCakeState,
        }
      }

      // Asegurar que cake_details fusione el estado previo para no perder campos
      if (parsed.cake_details && currentCakeState) {
        parsed.cake_details = {
          ...currentCakeState,
          ...parsed.cake_details,
        }
      }

      if (parsed.cake_details) {
        parsed.imageUrl = generateCakeImageUrl(
          parsed.cake_details.image_prompt,
          parsed.cake_details.name,
          parsed.cake_details
        )
      }

      return parsed
    } catch (modelError) {
      console.warn(`Excepción al contactar ${model}:`, modelError.message)
    }
  }

  // Fallback con memoria acumulativa si la API de Gemini falla o se queda sin cuota
  console.info('Activando motor conversacional inteligente libre de redundancias...')
  const fallback = getSmartFallbackReply(conversation, lastUserMsg, currentCakeState)
  fallback.imageUrl = generateCakeImageUrl(fallback.cake_details?.image_prompt, fallback.cake_details?.name, fallback.cake_details)
  return fallback
}
