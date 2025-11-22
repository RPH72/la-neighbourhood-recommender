import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { RecommendationService } from '../../../services/recommendation';
import { SearchCriteria } from '../../../models/search-criteria';

@Component({
  selector: 'app-form',
  imports: [FormsModule, CommonModule],
  templateUrl: './form.html',
  styleUrl: './form.css',
  standalone: true
})
export class Form {
  private recommendationService = inject(RecommendationService);

  isLoading = this.recommendationService.isLoading;
  results = this.recommendationService.results;
  hasSearched = this.recommendationService.hasSearched;

  // Criterios iniciales con todos los campos de la interfaz SearchCriteria
  criteria: SearchCriteria = {
    // CRITERIOS DE AISLAMIENTO/ENTORNO
    noiseTolerance: 5,      // 1 (Silencio) a 10 (Ruidoso)
    urbanDensity: 5,        // 1 (Naturaleza) a 10 (Urbano)
    safetyPriority: 8,      // 1 (Anonimato) a 10 (Máxima Seguridad)

    // CRITERIOS DE RECURSOS/FINANCIEROS
    budgetLevel: 5,         // 1 (Económico) a 10 (Lujo)
    needsHighSpeedNet: true,

    // CRITERIOS DE ESTILO DE VIDA/MOVILIDAD
    walkabilityScore: 7,    // 1 (Coche Obligatorio) a 10 (Todo a pie)
    transport24_7: true,
    needsMobilityAccess: false,

    // CRITERIOS COMUNITARIOS/SOCIALES
    communalFocus: 6,       // 1 (Aislado) a 10 (Comunidad fuerte)
    localBusinessDensity: 8, // 1 (Cadenas) a 10 (Locales/Éticos)

    // CRITERIOS DE AMENIDADES ESPECÍFICAS
    isPetFriendly: true,
    culturalGastronomic: 7, // 1 (Bajo) a 10 (Epicentro)
    eliteAmenities: false,
  };

  get isFormValid(): boolean {
    return true; // Simple validación, se asume que todos los números están en rango
  }

  onSubmit(): void {
    this.recommendationService.search(this.criteria);
  }

  // --- GETTERS DE ETIQUETAS ---

  get noiseLabel(): string {
    if (this.criteria.noiseTolerance < 3) return 'Silencio Total (1-2)';
    if (this.criteria.noiseTolerance > 7) return 'Muy Ruidoso (8-10)';
    return 'Tolerancia Media (3-7)';
  }

  get densityLabel(): string {
    if (this.criteria.urbanDensity < 3) return 'Naturaleza/Rural (1-2)';
    if (this.criteria.urbanDensity > 7) return 'Urbano/Densa (8-10)';
    return 'Residencial (3-7)';
  }

  get safetyLabel(): string {
    if (this.criteria.safetyPriority < 3) return 'Anonimato/Baja (1-2)';
    if (this.criteria.safetyPriority > 7) return 'Máxima Seguridad (8-10)';
    return 'Seguridad Estándar (3-7)';
  }

  get walkabilityLabel(): string {
    if (this.criteria.walkabilityScore < 3) return 'Coche Necesario (1-2)';
    if (this.criteria.walkabilityScore > 7) return 'Todo a pie (8-10)';
    return 'Transporte Mixto (3-7)';
  }
}
