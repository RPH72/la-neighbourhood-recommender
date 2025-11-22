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

  // Usamos la interfaz importada
  criteria: SearchCriteria = {
    noiseTolerance: 5,
    urbanDensity: 5,
    safetyPriority: 5,
    budgetLevel: 2,
    needsMobilityAccess: false,
    needsHighSpeedNet: true,
    isPetFriendly: false,
    walkable: false,
    nightLife: false
  };

  get isFormValid(): boolean {
    return true;
  }

  onSubmit(): void {
    this.recommendationService.search(this.criteria);
  }

  get noiseLabel(): string {
    if (this.criteria.noiseTolerance < 3) return 'Silencio (Perfil A)';
    if (this.criteria.noiseTolerance > 7) return 'Ruidoso (Perfil E)';
    return 'Medio';
  }

  get densityLabel(): string {
    if (this.criteria.urbanDensity < 3) return 'Naturaleza (Perfil D)';
    if (this.criteria.urbanDensity > 7) return 'Urbano (Perfil E)';
    return 'Residencial';
  }
}
