require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');

const app = express();
const PORT = process.env.PORT || 3000;

let zoneCache = null;
const CACHE_LIFETIME_MS = 3600000; 
let lastCacheUpdate = 0;

// --- 1. NORMALIZACIÓN ---
function normalizeRawData(rawData) {
  return rawData.map((data) => {
    const raw = data.raw_data;

    const safeAvgRent = parseFloat(raw.avg_monthly_rent) || 3000;
    const safeCrimeRate = parseFloat(raw.crime_rate_per_1000) || 3;
    const safeNoise = parseInt(raw.noise_level_db) || 60;
    const safeFiber = parseInt(raw.fiber_coverage_percent) || 50;
    const safeBizDensity = parseFloat(raw.local_biz_density) || 0.5;
    const safeCultureVenues = parseInt(raw.culture_venues) || 10;

    return {
      id: data.id,
      name: data.name,
      coordinates: data.coordinates,
      summary: data.summary,
      noiseLevel: Math.round(((safeNoise - 40) / 60) * 10),
      density: Math.round((Math.min(safeCultureVenues, 30) / 30) * 10),
      safetyIndex: Math.round(10 - Math.min(safeCrimeRate / 1, 9)),
      affordability: Math.round(Math.min(safeAvgRent / 1000, 10)),
      walkability: raw.transit_system === 'Excellent' ? 9 : 
                   raw.transit_system === 'Good' ? 7 :
                   raw.transit_system === 'Poor' ? 3 : 1,
      communityVibe: Math.round(Math.min(safeBizDensity * 10, 10)),
      localBizIndex: Math.round(Math.min(safeBizDensity * 10, 10)),
      cultureIndex: Math.round(Math.min((safeCultureVenues / 30) * 10, 10)),
      
      // Binarios
      mobilityAccessible: raw.transit_system === 'Excellent' || raw.transit_system === 'Good',
      hasHighSpeedFiber: safeFiber > 80, // Bajado a 80 para que haya más matches con tus datos actuales
      has24hTransport: raw.transit_system === 'Excellent',
      isPetFriendlyZone: true,
      hasEliteAmenities: safeAvgRent > 5000,
    };
  });
}

// --- 2. JUSTIFICACIÓN (LIMPIA SIN BINARIOS VACÍOS) ---
function generateJustification(criteria, zone, finalScore) {
  const justification = {
    score: `Match Score: ${finalScore}%`,
    matchSummary: [],
    mismatchSummary: [],
    binaryMatches: [],
  };

  const binaryChecks = [
    { client: criteria.needsMobilityAccess, zone: zone.mobilityAccessible, name: 'Mobility Access' },
    { client: criteria.isPetFriendly, zone: zone.isPetFriendlyZone, name: 'Pet Friendly' },
    { client: criteria.transport24_7, zone: zone.has24hTransport, name: '24/7 Transport' },
    { client: criteria.eliteAmenities, zone: zone.hasEliteAmenities, name: 'Elite Amenities' },
    { client: criteria.needsHighSpeedNet, zone: zone.hasHighSpeedFiber, name: 'High-Speed Fiber' },
  ];

  // IMPORTANTE: Solo añadimos a la lista si el usuario activó el check en el formulario
  binaryChecks.forEach(b => {
    if (b.client) {
      justification.binaryMatches.push(
        `${b.name}: ${b.zone ? '✅ MATCHED' : '❌ NOT MATCHED'}`
      );
    }
  });

  const scalarMetrics = [
    { val: zone.noiseLevel, name: 'Noise Tolerance', client: criteria.noiseTolerance },
    { val: zone.density, name: 'Urban Density', client: criteria.urbanDensity },
    { val: zone.safetyIndex, name: 'Safety Priority', client: criteria.safetyPriority },
    { val: 11 - zone.affordability, name: 'Budget Alignment', client: criteria.budgetLevel },
    { val: zone.walkability, name: 'Walkability', client: criteria.walkabilityScore },
    { val: zone.communityVibe, name: 'Community Vibe', client: criteria.communalFocus },
    { val: zone.cultureIndex, name: 'Cultural Offer', client: criteria.culturalGastronomic },
  ];

  scalarMetrics.sort((a, b) => b.client - a.client);

  scalarMetrics.filter(m => Math.abs(m.client - m.val) <= 2).slice(0, 3).forEach(m => {
    justification.matchSummary.push(`${m.name}: High compatibility (Zone: ${m.val}/10)`);
  });

  scalarMetrics.filter(m => Math.abs(m.client - m.val) >= 4).slice(0, 1).forEach(m => {
    justification.mismatchSummary.push(`${m.name}: Lower alignment (Zone: ${m.val}/10)`);
  });

  return justification;
}

// --- 3. MOTOR DE BÚSQUEDA ---
function calculateMatch(criteria, zoneProfiles) {
  const finalRecommendations = [];

  for (const zone of zoneProfiles) {
    // Filtros Duros (Binarios)
    if (criteria.needsMobilityAccess && !zone.mobilityAccessible) continue;
    if (criteria.isPetFriendly && !zone.isPetFriendlyZone) continue;
    if (criteria.transport24_7 && !zone.has24hTransport) continue;
    if (criteria.eliteAmenities && !zone.hasEliteAmenities) continue;
    if (criteria.needsHighSpeedNet && !zone.hasHighSpeedFiber) continue;

    let totalScore = 0;
    let totalWeight = 0;

    const scalarMetrics = [
      { client: criteria.noiseTolerance, zone: zone.noiseLevel },
      { client: criteria.urbanDensity, zone: zone.density },
      { client: criteria.safetyPriority, zone: zone.safetyIndex },
      { client: criteria.budgetLevel, zone: 11 - zone.affordability },
      { client: criteria.walkabilityScore, zone: zone.walkability },
      { client: criteria.communalFocus, zone: zone.communityVibe },
      { client: criteria.localBusinessDensity, zone: zone.localBizIndex },
      { client: criteria.culturalGastronomic, zone: zone.cultureIndex },
    ];

    scalarMetrics.forEach(m => {
      const weight = m.client;
      const match = 1 - (Math.abs(m.client - m.zone) / 9);
      totalScore += weight * match;
      totalWeight += weight;
    });

    const finalScore = totalWeight > 0 ? (totalScore / totalWeight) * 100 : 0;

    finalRecommendations.push({
      id: zone.id,
      name: zone.name,
      coordinates: zone.coordinates,
      score: Math.round(finalScore),
      justification: generateJustification(criteria, zone, Math.round(finalScore)),
      summary: zone.summary,
    });
  }
  return finalRecommendations.sort((a, b) => b.score - a.score);
}

// --- 4. DATA FETCHING (CON RANDOMIZER PARA DEBUG) ---
async function getZoneData() {
  try {
    const resp = await fetch('https://parseapi.back4app.com/classes/Neighborhood', {
      method: 'GET',
      headers: {
        'X-Parse-Application-Id': process.env.PARSE_APP_ID,
        'X-Parse-Master-Key': process.env.PARSE_MASTER_KEY,
      },
    });
    const response = await resp.json();

    return response.results.map((item, index) => ({
      id: item.objectId || `z-${index}`,
      name: item.name || `Zone ${index}`,
      summary: item.summary || `A unique area in Los Angeles.`,
      coordinates: [
        item.geoPosition?.latitude || 34.0522 + (Math.random() * 0.1 - 0.05),
        item.geoPosition?.longitude || -118.2437 + (Math.random() * 0.1 - 0.05)
      ],
      raw_data: {
        avg_monthly_rent: parseFloat(item.avg_monthly_rent) || Math.floor(Math.random() * 4000) + 1500,
        crime_rate_per_1000: parseFloat(item.crime_rate_per_1000) || (Math.random() * 5).toFixed(1),
        transit_system: item.transit_system || ['Poor', 'Good', 'Excellent'][Math.floor(Math.random() * 3)],
        fiber_coverage_percent: parseInt(item.fiber_coverage_percent) || Math.floor(Math.random() * 40) + 60,
        noise_level_db: parseInt(item.noise_level_db) || Math.floor(Math.random() * 30) + 45,
        local_biz_density: parseFloat(item.local_biz_density) || Math.random().toFixed(2),
        culture_venues: parseInt(item.culture_venues) || Math.floor(Math.random() * 20),
      }
    }));
  } catch (e) {
    return []; // O getDefaultZoneData()
  }
}

// --- RESTO DE EXPRESS ---
app.use(cors());
app.use(bodyParser.json());

app.post('/api/recommend', async (req, res) => {
  const zoneProfiles = await loadZoneProfiles();
  const recommendations = calculateMatch(req.body, zoneProfiles);
  res.json(recommendations);
});

async function loadZoneProfiles() {
  const now = Date.now();
  if (zoneCache && now - lastCacheUpdate < CACHE_LIFETIME_MS) return zoneCache;
  const data = await getZoneData();
  zoneCache = normalizeRawData(data);
  lastCacheUpdate = now;
  return zoneCache;
}

app.listen(PORT, () => console.log(`🚀 Server on port ${PORT}`));