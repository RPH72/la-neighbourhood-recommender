const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');

const app = express();
const PORT = 3000;

// --- TIPOS DE DATOS (Para referencia, no son TypeScript) ---
/*
interface SearchCriteria {
  // 1 (Silencio total) a 10 (Ruidoso)
  noiseTolerance: number;
  // 1 (Naturaleza/Baja) a 10 (Urbano/Densa)
  urbanDensity: number;
  // 1 (Anonimato) a 10 (Máxima Seguridad)
  safetyPriority: number;
  // 1 (Económico/Público) a 10 (Lujo/Élite)
  budgetLevel: number;
  // 1 (Coche Obligatorio) a 10 (Todo a pie)
  walkabilityScore: number;
  // 1 (Aislado) a 10 (Comunidad fuerte)
  communalFocus: number;
  // 1 (Cadenas) a 10 (Negocios Locales/Éticos)
  localBusinessDensity: number;
  // 1 (Bajo) a 10 (Epicentro)
  culturalGastronomic: number;

  // Booleanos (Filtros duros)
  needsHighSpeedNet: boolean;
  transport24_7: boolean;
  needsMobilityAccess: boolean;
  isPetFriendly: boolean;
  eliteAmenities: boolean;
}

interface ZoneProfile {
  id: string;
  name: string;
  coordinates: [number, number];
  // Normalizados de 1 a 10 (Métricas del barrio, donde 10 es el máximo de esa métrica)
  noiseLevel: number; // 1 (silencio) a 10 (ruido)
  density: number;    // 1 (baja) a 10 (alta)
  safetyIndex: number; // 1 (peligroso) a 10 (seguro)
  affordability: number; // 1 (asequible) a 10 (caro) - ¡INVERSO a BudgetLevel!
  walkability: number; // 1 (baja) a 10 (alta)
  communityVibe: number; // 1 (baja) a 10 (alta)
  localBizIndex: number; // 1 (cadenas) a 10 (locales)
  cultureIndex: number; // 1 (bajo) a 10 (alto)

  // Binarios (Booleans)
  mobilityAccessible: boolean;
  hasHighSpeedFiber: boolean;
  has24hTransport: boolean;
  isPetFriendlyZone: boolean;
  hasEliteAmenities: boolean;
}
*/

// --- SIMULACIÓN DE DATOS DE LOS BARRIOS (ZONE_PROFILES) ---
// Estos datos deberían provenir de las APIs de L.A., pero se simulan aquí normalizados a 1-10.
const ZONE_PROFILES = [
    // 1. Downtown (Perfil Arya/Tyrion)
    {
        id: 'dt-la',
        name: 'Downtown Los Angeles (DTLA)',
        coordinates: [34.0407, -118.2468],
        noiseLevel: 10,
        density: 10,
        safetyIndex: 5,
        affordability: 9, // Caro
        walkability: 9,
        communityVibe: 4,
        localBizIndex: 6,
        cultureIndex: 10,
        mobilityAccessible: true,
        hasHighSpeedFiber: true,
        has24hTransport: true,
        isPetFriendlyZone: true,
        hasEliteAmenities: false,
    },
    // 2. Bel-Air (Perfil Cersei)
    {
        id: 'bel-air',
        name: 'Bel-Air (Westside)',
        coordinates: [34.0860, -118.4552],
        noiseLevel: 2,
        density: 1,
        safetyIndex: 9,
        affordability: 10, // Muy caro
        walkability: 1,
        communityVibe: 1,
        localBizIndex: 1,
        cultureIndex: 3,
        mobilityAccessible: false,
        hasHighSpeedFiber: true,
        has24hTransport: false,
        isPetFriendlyZone: true,
        hasEliteAmenities: true,
    },
    // 3. Topanga Canyon (Perfil Jon Snow/Naturaleza)
    {
        id: 'topanga',
        name: 'Topanga Canyon',
        coordinates: [34.0919, -118.6021],
        noiseLevel: 1,
        density: 2,
        safetyIndex: 8,
        affordability: 4, // Moderado
        walkability: 2,
        communityVibe: 9,
        localBizIndex: 7,
        cultureIndex: 1,
        mobilityAccessible: false, // Asumimos barreras en la montaña
        hasHighSpeedFiber: false, // Asumimos dificultad para fibra
        has24hTransport: false,
        isPetFriendlyZone: true,
        hasEliteAmenities: false,
    },
    // 4. Silver Lake (Perfil Daenerys/Punto Medio)
    {
        id: 'silver-lake',
        name: 'Silver Lake',
        coordinates: [34.0869, -118.2702],
        noiseLevel: 6,
        density: 7,
        safetyIndex: 7,
        affordability: 6, // Medio-Alto
        walkability: 7,
        communityVibe: 8,
        localBizIndex: 9, // Muchos negocios locales
        cultureIndex: 7,
        mobilityAccessible: true,
        hasHighSpeedFiber: true,
        has24hTransport: true,
        isPetFriendlyZone: true,
        hasEliteAmenities: false,
    }
];

// --- MIDDLEWARE ---
app.use(cors());
app.use(bodyParser.json());

// Función de ayuda para calcular la justificación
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
        { client: criteria.needsHighSpeedNet, zone: zone.hasHighSpeedFiber, name: 'Fibra Óptica' }
    ];

    for (const b of binaryCriteria) {
        if (b.client) {
            justification.binaryMatches.push(`- ${b.name}: ${b.zone ? '✅ Coincide' : '❌ NO Coincide (Fallo Crítico)'}`);
        }
    }

    // 2. Análisis de Métricas Escalares (Puntos fuertes y débiles)
    const scalarMetrics = [
        { client: criteria.noiseTolerance, zone: zone.noiseLevel, name: 'Tolerancia al Ruido', weight: criteria.noiseTolerance },
        { client: criteria.urbanDensity, zone: zone.density, name: 'Densidad Urbana', weight: criteria.urbanDensity },
        { client: criteria.safetyPriority, zone: zone.safetyIndex, name: 'Prioridad de Seguridad', weight: criteria.safetyPriority },
        // El budgetLevel se compara con la Afordabilidad, que es inverso
        { client: criteria.budgetLevel, zone: 11 - zone.affordability, name: 'Nivel Presupuestario', weight: criteria.budgetLevel },
        { client: criteria.walkabilityScore, zone: zone.walkability, name: 'Acceso a Pie', weight: criteria.walkabilityScore },
        { client: criteria.communalFocus, zone: zone.communityVibe, name: 'Foco Comunitario', weight: criteria.communalFocus },
        { client: criteria.localBusinessDensity, zone: zone.localBizIndex, name: 'Negocios Locales', weight: criteria.localBusinessDensity },
        { client: criteria.culturalGastronomic, zone: zone.cultureIndex, name: 'Oferta Cultural/Gastronómica', weight: criteria.culturalGastronomic },
    ];

    // Identificar los 3 criterios con mayor peso donde la coincidencia es alta (Match) o baja (Mismatch)
    scalarMetrics.sort((a, b) => b.weight - a.weight);

    const topMatches = scalarMetrics.filter(m => Math.abs(m.client - m.zone) <= 2).slice(0, 2);
    const topMismatches = scalarMetrics.filter(m => Math.abs(m.client - m.zone) >= 4).slice(0, 1);

    for (const m of topMatches) {
        justification.matchSummary.push(`- **${m.name}** (Prioridad ${m.weight}/10): El barrio cumple con creces. Valor del barrio: ${m.zone}/10.`);
    }

    for (const m of topMismatches) {
        justification.mismatchSummary.push(`- **${m.name}** (Prioridad ${m.weight}/10): El barrio está lejos de lo deseado. Cliente: ${m.client}/10, Barrio: ${m.zone}/10.`);
    }

    return justification;
}


// --- LÓGICA DE NEGOCIO (El "Motor de Recomendación" Universal) ---
function calculateMatch(criteria) {
    const finalRecommendations = [];

    for (const zone of ZONE_PROFILES) {
        let totalScore = 0;
        let totalWeight = 0;

        // --- 1. FILTROS DUROS (Criterios Binarios) ---
        // Si el cliente necesita una característica binaria y la zona no la tiene, el barrio se descarta (score 0).
        if (criteria.needsMobilityAccess && !zone.mobilityAccessible) continue;
        if (criteria.isPetFriendly && !zone.isPetFriendlyZone) continue;
        if (criteria.transport24_7 && !zone.has24hTransport) continue;
        if (criteria.eliteAmenities && !zone.hasEliteAmenities) continue;
        if (criteria.needsHighSpeedNet && !zone.hasHighSpeedFiber) continue;

        // --- 2. CÁLCULO PONDERADO (Métricas Escalares 1-10) ---

        // NOTA: El budgetLevel del cliente es 1 (económico) a 10 (lujo).
        // La Affordability de la zona es 1 (asequible) a 10 (caro).
        // Para comparar, invertimos la Affordability del barrio: 11 - Affordability
        const affordabilityForClient = 11 - zone.affordability;

        // Definición de las métricas escalares que se van a comparar
        const scalarMetrics = [
            { client: criteria.noiseTolerance, zone: zone.noiseLevel, weight: criteria.noiseTolerance },
            { client: criteria.urbanDensity, zone: zone.density, weight: criteria.urbanDensity },
            { client: criteria.safetyPriority, zone: zone.safetyIndex, weight: criteria.safetyPriority },
            { client: criteria.budgetLevel, zone: affordabilityForClient, weight: criteria.budgetLevel },
            { client: criteria.walkabilityScore, zone: zone.walkability, weight: criteria.walkabilityScore },
            { client: criteria.communalFocus, zone: zone.communityVibe, weight: criteria.communalFocus },
            { client: criteria.localBusinessDensity, zone: zone.localBizIndex, weight: criteria.localBusinessDensity },
            { client: criteria.culturalGastronomic, zone: zone.cultureIndex, weight: criteria.culturalGastronomic },
        ];

        // La suma de las coincidencias ponderadas
        for (const metric of scalarMetrics) {
            // El peso del criterio es su valor (1-10). Los clientes dan más peso a lo que valoran más.
            const weight = metric.client;

            // La diferencia máxima es 9 (10-1).
            const difference = Math.abs(metric.client - metric.zone);

            // Coincidencia: De 0 (pésimo) a 1 (perfecto).
            // 1 - (Diferencia normalizada)
            const match = 1 - (difference / 9);

            // Puntuación: Coincidencia x Peso
            totalScore += weight * match;
            totalWeight += weight;
        }

        // Puntuación Final Normalizada (sobre 100)
        // Se normaliza dividiendo la puntuación total por el peso total posible.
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
            justification: generateJustification(criteria, zone, Math.round(finalScore))
        });
    }

    // Ordenar los resultados por puntuación de mayor a menor
    return finalRecommendations.sort((a, b) => b.score - a.score);
}

// --- ENDPOINT API ---
app.post('/api/recommend', (req, res) => {
    const criteria = req.body;

    console.log('🧠 Analizando perfil (Node.js):', criteria);

    // Simulamos un retraso de 1 segundo para parecer que "pensamos"
    setTimeout(() => {
        const recommendations = calculateMatch(criteria);
        res.json(recommendations);
    }, 1000);
});

// --- INICIAR SERVIDOR ---
app.listen(PORT, () => {
    console.log(`🚀 Servidor Node.js corriendo en http://localhost:${PORT}`);
});
