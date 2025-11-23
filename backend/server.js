const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');

const app = express();
const PORT = 3000;

// --- CONFIGURACIÓN DE CACHÉ EN MEMORIA ---
// El dato se pierde si el servidor se reinicia o después del tiempo de vida (CACHE_LIFETIME_MS).
let zoneCache = null;
const CACHE_LIFETIME_MS = 3600000; // 1 hora
let lastCacheUpdate = 0;

// --- 1. SIMULACIÓN DE DATOS DE ORIGEN (External APIs/Raw Data) ---
// NOTA: Para mantener la coherencia con el JSON proporcionado, el campo 'summary' y los
// datos normalizados se añaden aquí, aunque 'normalizeRawData' los recalculará.
const RAW_ZONE_DATA_SIMULATION = getZoneData();

// const RAW_ZONE_DATA_SIMULATION = [
//   {
//     id: 'dt-la',
//     name: 'Downtown Los Angeles (DTLA)',
//     coordinates: [34.0407, -118.2468],
//     raw_data: {
//       avg_monthly_rent: 2900,
//       crime_rate_per_1000: 5.5,
//       transit_system: 'Excellent',
//       fiber_coverage_percent: 98,
//       noise_level_db: 75,
//       local_biz_density: 0.7,
//       culture_venues: 25,
//     },
//     // El motor usa el campo 'summary'
//     summary:
//       'Centro urbano vibrante, ideal para profesionales que buscan alta densidad, vida nocturna, excelente transporte público (24h) y una rica oferta cultural y de negocios locales. El coste es alto (affordability 3/10) y la seguridad es una preocupación media-alta.',
//   },
//   {
//     id: 'bel-air',
//     name: 'Bel-Air (Westside)',
//     coordinates: [34.086, -118.4552],
//     raw_data: {
//       avg_monthly_rent: 9500,
//       crime_rate_per_1000: 0.8,
//       transit_system: 'Poor',
//       fiber_coverage_percent: 100,
//       noise_level_db: 40,
//       local_biz_density: 0.1,
//       culture_venues: 3,
//     },
//     // El motor usa el campo 'summary'
//     summary:
//       'Lujo y exclusividad en el Westside. Enfocado en la máxima seguridad y el silencio, con las mayores comodidades. El coste es muy elevado (affordability 10/10), la densidad es baja y no es un área accesible a pie ni bien comunicada por transporte público.',
//   },
//   {
//     id: 'topanga',
//     name: 'Topanga Canyon',
//     coordinates: [34.0919, -118.6021],
//     raw_data: {
//       avg_monthly_rent: 2100,
//       crime_rate_per_1000: 1.2,
//       transit_system: 'None',
//       fiber_coverage_percent: 20,
//       noise_level_db: 35,
//       local_biz_density: 0.4,
//       culture_venues: 2,
//     },
//     // El motor usa el campo 'summary'
//     summary:
//       'Refugio natural en el cañón. Ideal para quienes buscan bajo ruido, baja densidad y vibraciones comunitarias fuertes. El coste es moderado (affordability 2/10), pero la conectividad (fibra, transporte) y el acceso a pie son muy limitados.',
//   },
//   {
//     id: 'silver-lake',
//     name: 'Silver Lake',
//     coordinates: [34.0869, -118.2702],
//     raw_data: {
//       avg_monthly_rent: 2400,
//       crime_rate_per_1000: 2.5,
//       transit_system: 'Good',
//       fiber_coverage_percent: 95,
//       noise_level_db: 60,
//       local_biz_density: 0.85,
//       culture_venues: 12,
//     },
//     // El motor usa el campo 'summary'
//     summary:
//       'Barrio de moda con alta vitalidad comunitaria, buena mezcla de negocios locales y un coste medio-alto (affordability 2/10). Ofrece buen transporte público y fibra óptica. La densidad es alta y el ruido/seguridad es medio.',
//   },
// ];

// --- 2. FUNCIÓN DE NORMALIZACIÓN (El paso clave antes de la caché) ---
// Transforma los datos crudos a la escala uniforme de 1-10.
function normalizeRawData(rawData) {
  console.log('--- Proceso de Normalización: Convertiendo Raw Data a 1-10 ---');

  // Aquí es donde entraría la lógica real de mapeo (ej. Mapear Renta $9500 a Afordabilidad 10).
  return rawData.map((data) => {
    // La lógica de normalización debe usar los datos crudos (data.raw_data)
    const raw = data.raw_data;

    // EJEMPLO DE LÓGICA DE NORMALIZACIÓN:

    let normalized = {
      id: data.id,
      name: data.name,
      coordinates: data.coordinates,
      summary: data.summary,

      // --- Métricas Escalares (1-10) ---
      noiseLevel: Math.round((raw.noise_level_db / 100) * 10),
      // La densidad no se simula en raw, usamos un valor fijo para el ejemplo
      density: data.id === 'dt-la' || data.id === 'silver-lake' ? 8 : 2,
      safetyIndex: Math.round(10 - raw.crime_rate_per_1000 / 1), // Simulación: 1/1000 = 9/10
      affordability: Math.round(raw.avg_monthly_rent / 1000), // Simulación: $10000 = 10/10 (Caro)
      walkability: data.id === 'dt-la' ? 9 : 3, // Simplificado
      communityVibe: data.id === 'topanga' || data.id === 'silver-lake' ? 8 : 3, // Simplificado
      localBizIndex: Math.round(raw.local_biz_density * 10), // Simulación: 0.9 = 9/10
      cultureIndex: Math.round(raw.culture_venues / 3), // Simulación: 30 lugares = 10/10

      // --- Criterios Binarios (boolean) ---
      mobilityAccessible: raw.transit_system === 'Excellent' || raw.transit_system === 'Good',
      hasHighSpeedFiber: raw.fiber_coverage_percent > 90,
      has24hTransport: raw.transit_system === 'Excellent',
      isPetFriendlyZone: true, // Asumimos LA es pet friendly en general
      hasEliteAmenities: raw.avg_monthly_rent > 5000,
    };

    // Aseguramos que los valores 1-10 estén dentro de rango
    Object.keys(normalized).forEach((key) => {
      if (typeof normalized[key] === 'number' && key !== 'avg_monthly_rent') {
        normalized[key] = Math.max(1, Math.min(10, normalized[key]));
      }
    });

    return normalized;
  });
}

// --- 3. FUNCIÓN DE CARGA CON CACHÉ ---
async function loadZoneProfiles() {
  const now = Date.now();

  // 1. Verificar Caché en Memoria
  if (zoneCache && now - lastCacheUpdate < CACHE_LIFETIME_MS) {
    console.log('✅ Perfiles cargados desde la Caché en Memoria (Válida).');
    return zoneCache;
  }

  // 2. Caché vacía o expirada. Recargar desde las APIs externas (simuladas).
  console.log('⚠️ Caché vacía o expirada. Ejecutando Proceso de Ingestión...');

  // Simulamos un retraso para las llamadas a la API
  await new Promise((resolve) => setTimeout(resolve, 500));

  const normalizedData = getZoneData();

  // Actualizar la caché en memoria y la marca de tiempo
  zoneCache = normalizedData;
  lastCacheUpdate = now;

  return zoneCache;
}

// --- LÓGICA DE NEGOCIO (Motor de Recomendación) ---

function generateJustification(criteria, zone, finalScore) {
  const justification = {
    score: `Puntuación de Coincidencia: ${finalScore}%`,
    matchSummary: [],
    mismatchSummary: [],
    binaryMatches: [],
  };

  // 1. Análisis Binario (Filtros Duros)
  const binaryCriteria = [
    { client: criteria.needsMobilityAccess, zone: zone.mobilityAccessible, name: 'Accesibilidad' },
    { client: criteria.isPetFriendly, zone: zone.isPetFriendlyZone, name: 'Mascotas (Dracs)' },
    { client: criteria.transport24_7, zone: zone.has24hTransport, name: 'Transporte 24/7' },
    { client: criteria.eliteAmenities, zone: zone.hasEliteAmenities, name: 'Servicios de Élite' },
    { client: criteria.needsHighSpeedNet, zone: zone.hasHighSpeedFiber, name: 'Fibra Óptica' },
  ];

  for (const b of binaryCriteria) {
    if (b.client) {
      justification.binaryMatches.push(
        `- ${b.name}: ${b.zone ? '✅ Coincide' : '❌ NO Coincide (Fallo Crítico)'}`
      );
    }
  }

  // 2. Análisis de Métricas Escalares (Puntos fuertes y débiles)
  const scalarMetrics = [
    {
      client: criteria.noiseTolerance,
      zone: zone.noiseLevel,
      name: 'Tolerancia al Ruido',
      weight: criteria.noiseTolerance,
    },
    {
      client: criteria.urbanDensity,
      zone: zone.density,
      name: 'Densidad Urbana',
      weight: criteria.urbanDensity,
    },
    {
      client: criteria.safetyPriority,
      zone: zone.safetyIndex,
      name: 'Prioridad de Seguridad',
      weight: criteria.safetyPriority,
    },
    // El budgetLevel se compara con la Afordabilidad, que es inverso
    {
      client: criteria.budgetLevel,
      zone: 11 - zone.affordability,
      name: 'Nivel Presupuestario',
      weight: criteria.budgetLevel,
    },
    {
      client: criteria.walkabilityScore,
      zone: zone.walkability,
      name: 'Acceso a Pie',
      weight: criteria.walkabilityScore,
    },
    {
      client: criteria.communalFocus,
      zone: zone.communityVibe,
      name: 'Foco Comunitario',
      weight: criteria.communalFocus,
    },
    {
      client: criteria.localBusinessDensity,
      zone: zone.localBizIndex,
      weight: criteria.localBusinessDensity,
    },
    {
      client: criteria.culturalGastronomic,
      zone: zone.cultureIndex,
      name: 'Oferta Cultural/Gastronómica',
      weight: criteria.culturalGastronomic,
    },
  ];

  // Identificar los 3 criterios con mayor peso donde la coincidencia es alta (Match) o baja (Mismatch)
  scalarMetrics.sort((a, b) => b.weight - a.weight);

  const topMatches = scalarMetrics.filter((m) => Math.abs(m.client - m.zone) <= 2).slice(0, 3);
  const topMismatches = scalarMetrics.filter((m) => Math.abs(m.client - m.zone) >= 4).slice(0, 1);

  for (const m of topMatches) {
    justification.matchSummary.push(
      `- **${m.name}** (Prioridad ${m.weight}/10): El barrio cumple con creces. Valor del barrio: ${m.zone}/10.`
    );
  }

  for (const m of topMismatches) {
    justification.mismatchSummary.push(
      `- **${m.name}** (Prioridad ${m.weight}/10): El barrio está lejos de lo deseado. Cliente: ${m.client}/10, Barrio: ${m.zone}/10.`
    );
  }

  return justification;
}

function calculateMatch(criteria, zoneProfiles) {
  const finalRecommendations = [];

  for (const zone of zoneProfiles) {
    let totalScore = 0;
    let totalWeight = 0;

    // --- 1. FILTROS DUROS (Criterios Binarios) ---
    if (criteria.needsMobilityAccess && !zone.mobilityAccessible) continue;
    if (criteria.isPetFriendly && !zone.isPetFriendlyZone) continue;
    if (criteria.transport24_7 && !zone.has24hTransport) continue;
    if (criteria.eliteAmenities && !zone.hasEliteAmenities) continue;
    if (criteria.needsHighSpeedNet && !zone.hasHighSpeedFiber) continue;

    // --- 2. CÁLCULO PONDERADO (Métricas Escalares 1-10) ---

    const affordabilityForClient = 11 - zone.affordability;

    const scalarMetrics = [
      { client: criteria.noiseTolerance, zone: zone.noiseLevel, weight: criteria.noiseTolerance },
      { client: criteria.urbanDensity, zone: zone.density, weight: criteria.urbanDensity },
      { client: criteria.safetyPriority, zone: zone.safetyIndex, weight: criteria.safetyPriority },
      { client: criteria.budgetLevel, zone: affordabilityForClient, weight: criteria.budgetLevel },
      {
        client: criteria.walkabilityScore,
        zone: zone.walkability,
        weight: criteria.walkabilityScore,
      },
      { client: criteria.communalFocus, zone: zone.communityVibe, weight: criteria.communalFocus },
      {
        client: criteria.localBusinessDensity,
        zone: zone.localBizIndex,
        weight: criteria.localBusinessDensity,
      },
      {
        client: criteria.culturalGastronomic,
        zone: zone.cultureIndex,
        weight: criteria.culturalGastronomic,
      },
    ];

    for (const metric of scalarMetrics) {
      const weight = metric.client;
      const difference = Math.abs(metric.client - metric.zone);
      const match = 1 - difference / 9;

      totalScore += weight * match;
      totalWeight += weight;
    }

    let finalScore = 0;
    if (totalWeight > 0) {
      finalScore = (totalScore / totalWeight) * 100;
    }

    // --- 3. CREACIÓN DEL RESULTADO ---
    finalRecommendations.push({
      id: zone.id,
      name: zone.name,
      coordinates: zone.coordinates,
      score: Math.round(finalScore),
      justification: generateJustification(criteria, zone, Math.round(finalScore)),
      summary: zone.summary, // <--- CAMBIO CLAVE: Incluir el summary en la respuesta
    });
  }

  return finalRecommendations.sort((a, b) => b.score - a.score);
}

// --- MIDDLEWARE ---
app.use(cors());
app.use(bodyParser.json());

// --- ENDPOINT API ---
app.post('/api/recommend', async (req, res) => {
  try {
    const criteria = req.body;

    // Cargar o recargar los perfiles del barrio (usando la caché)
    const zoneProfiles = await loadZoneProfiles();

    console.log('🧠 Analizando perfil (Node.js):', criteria);

    // Simulamos un retraso de 1 segundo para la respuesta del motor
    await new Promise((resolve) => setTimeout(resolve, 1000));

    const recommendations = calculateMatch(criteria, zoneProfiles);

    res.json(recommendations);
  } catch (error) {
    console.error('Error en el endpoint /api/recommend:', error);
    res.status(500).json({ error: 'Fallo interno del servidor al calcular recomendaciones.' });
  }
});

// --- INICIAR SERVIDOR ---
app.listen(PORT, () => {
  console.log(`🚀 Servidor Node.js corriendo en http://localhost:${PORT}`);
  // Cargar los perfiles inmediatamente al iniciar para reducir la latencia de la primera solicitud.
  loadZoneProfiles().catch((err) => console.error('Error al cargar perfiles iniciales:', err));
});

async function getZoneData() {
  const resp = await fetch('https://parseapi.back4app.com/classes/Neighborhood', {
    method: 'GET',
    headers: {
      'X-Parse-Application-Id': 'bREwgcWMws6lAdWO57S8C9fpdVuTg3xpseqoqLqc',
      'X-Parse-Master-Key': 'DDzEwtdmOc8GaN6U371G6wVkzHVbV4wc1XqjYcdq',
    },
  });

  const response = await resp.json();

  const data = response.results.map((item) => ({
    Name: item.name,
    Summary: item.summary,
    coordinates: [  item.geoPosition?.latitude || 0,
  item.geoPosition?.longitude || 0],
  }));

  addRandomZoneData(data);
  return data;
}

function addRandomZoneData(data) {
  for (const item of data) {
    item.noiseTolerance = Math.floor(Math.random() * 9 + 1); // 1 (Silencio total) a 10 (Ruidoso)
    item.urbanDensity = Math.floor(Math.random() * 9 + 1); // 1 (Naturaleza/Baja) a 10 (Urbano/Densa)
    item.safetyPriority = Math.floor(Math.random() * 9 + 1); // 1 (Anonimato) a 10 (Máxima Seguridad)

    // CRITERIOS DE RECURSOS/FINANCIEROS
    item.budgetLevel = Math.floor(Math.random() * 9 + 1); // 1 (Económico/Público) a 10 (Lujo/Élite)
    item.needsHighSpeedNet = Math.round(Math.random()) == 0; // Requisito binario de Bran

    // CRITERIOS DE ESTILO DE VIDA/MOVILIDAD
    item.walkabilityScore = Math.floor(Math.random() * 9 + 1); // 1 (Coche Obligatorio) a 10 (Todo a pie)
    item.transport24_7 = Math.round(Math.random()) == 0; // Requisito binario de Arya
    item.needsMobilityAccess = Math.round(Math.random()) == 0; // Requisito binario de Bran

    // CRITERIOS COMUNITARIOS/SOCIALES
    item.communalFocus = Math.floor(Math.random() * 9 + 1); // 1 (Aislado) a 10 (Comunidad fuerte)
    item.localBusinessDensity = Math.floor(Math.random() * 9 + 1); // 1 (Cadenas) a 10 (Negocios Locales/Éticos)

    // CRITERIOS DE AMENIDADES ESPECÍFICAS
    item.isPetFriendly = Math.round(Math.random()) == 0; // Requisito binario de Daenerys
    item.culturalGastronomic = Math.floor(Math.random() * 9 + 1); // 1 (Bajo) a 10 (Epicentro)
    item.eliteAmenities = Math.round(Math.random()) == 0; // Requisito binario de Cersei (Acceso a escuelas/tiendas de élite)
  }
}
