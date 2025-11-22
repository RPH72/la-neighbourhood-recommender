const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');

const app = express();
const PORT = 3000;

// --- MIDDLEWARE ---
app.use(cors()); // Permite que Angular (puerto 4200) hable con Node
app.use(bodyParser.json());

// --- LÓGICA DE NEGOCIO (El "Motor de Recomendación") ---
function calculateMatch(criteria) {
    const results = [];

    // Lógica 1: Perfil "Caos Urbano / Downtown"
    if (criteria.urbanDensity > 7 && criteria.noiseTolerance > 5) {
        let score = 90;
        if (criteria.nightLife) score += 5;
        if (criteria.walkable) score += 4;

        results.push({
            id: 'dt-la',
            name: 'Downtown Los Angeles (Arts District)',
            coordinates: [34.0407, -118.2468],
            score: Math.min(score, 100),
            justification: {
                noiseLevel: 'Alto (Vibrante, 75dB avg)',
                amenitiesFound: ['Metro 24h', 'Lofts Industriales', 'Vida Nocturna'],
                safetyIndex: 'Moderado (Vigilancia privada)'
            }
        });
    }

    // Lógica 2: Perfil "Zen / Naturaleza"
    if (criteria.urbanDensity < 4 && criteria.noiseTolerance < 4) {
        let score = 85;
        if (criteria.isPetFriendly) score += 10;
        // Penalizamos si quiere fibra en medio del bosque
        if (criteria.needsHighSpeedNet) score -= 5;

        results.push({
            id: 'topanga',
            name: 'Topanga Canyon',
            coordinates: [34.0919, -118.6021],
            score: Math.min(score, 100),
            justification: {
                noiseLevel: 'Silencio Absoluto (30dB avg)',
                amenitiesFound: ['Senderismo', 'Mercados Orgánicos', 'Comunidad Local'],
                safetyIndex: 'Alto (Aislado)'
            }
        });
    }

    // Lógica 3: El "Punto Medio" (Silver Lake)
    if (criteria.urbanDensity >= 4 && criteria.urbanDensity <= 7) {
        results.push({
            id: 'silver-lake',
            name: 'Silver Lake',
            coordinates: [34.0869, -118.2702],
            score: 88,
            justification: {
                noiseLevel: 'Medio (Residencial + Tráfico local)',
                amenitiesFound: ['Cafeterías de Especialidad', 'Pet Friendly', 'Walkable'],
                safetyIndex: 'Alto'
            }
        });
    }

    // Lógica 4: Input Sorpresa (Contradicción: Silencio + Rascacielos)
    if (criteria.noiseTolerance < 2 && criteria.urbanDensity > 8) {
        results.push({
            id: 'bunker-hill',
            name: 'Bunker Hill (Pisos Altos)',
            coordinates: [34.0522, -118.2437],
            score: 75,
            justification: {
                noiseLevel: 'Bajo (Aislamiento acústico de lujo)',
                amenitiesFound: ['Vistas Panorámicas', 'Seguridad 24h', 'Elevadores Privados'],
                safetyIndex: 'Muy Alto'
            }
        });
    }

    return results;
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
