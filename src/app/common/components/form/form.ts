import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router'; // Importamos el Router
import { RecommendationService } from '../../../services/recommendation';
import { SearchCriteria } from '../../../models/search-criteria';

@Component({
  selector: 'app-form',
  // Importamos RouterOutlet y RouterLink si se fueran a usar en el template,
  // pero solo necesitamos Router para navegar programáticamente.
  imports: [FormsModule, CommonModule],
  templateUrl: './form.html',
  styleUrl: './form.css', // Asumo que mantienes el CSS separado
  standalone: true
})
export class Form {
  // Inyección de servicios
  private recommendationService = inject(RecommendationService);
  private router = inject(Router); // Inyectamos el Router

  isLoading = this.recommendationService.isLoading;

  // Criterios iniciales - More permissive by default
  criteria: SearchCriteria = {
    // CRITERIOS DE AISLAMIENTO/ENTORNO
    noiseTolerance: 5, urbanDensity: 5, safetyPriority: 8,
    // CRITERIOS DE RECURSOS/FINANCIEROS
    budgetLevel: 5, needsHighSpeedNet: false,
    // CRITERIOS DE ESTILO DE VIDA/MOVILIDAD
    walkabilityScore: 7, transport24_7: false, needsMobilityAccess: false,
    // CRITERIOS COMUNITARIOS/SOCIALES
    communalFocus: 6, localBusinessDensity: 8,
    // CRITERIOS DE AMENIDADES ESPECÍFICAS
    isPetFriendly: false, culturalGastronomic: 7, eliteAmenities: false,
  };

  get isFormValid(): boolean {
    return true; // Simple validación
  }

  // Lógica de envío: Inicia la búsqueda y luego navega a la página de resultados
  onSubmit(): void {
    // 1. Inicia la búsqueda (asíncrona)
    this.recommendationService.search(this.criteria);

    // 2. Navega inmediatamente a la página de resultados.
    // La página de resultados (ResultsComponent) se encargará de mostrar el spinner
    // mientras 'isLoading' sea true.
    this.router.navigate(['/results']);
  }

  // --- GETTERS DE ETIQUETAS (sin cambios) ---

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
