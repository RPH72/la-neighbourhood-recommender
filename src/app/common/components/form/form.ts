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
  // Injection of services
  private recommendationService = inject(RecommendationService);
  private router = inject(Router); // Router injection

  isLoading = this.recommendationService.isLoading;

  // Initial criteria - More permissive by default
  criteria: SearchCriteria = {
    // ISOLATION/ENVIRONMENT CRITERIA
    noiseTolerance: 5, urbanDensity: 5, safetyPriority: 8,
    // RESOURCES/FINANCIAL CRITERIA
    budgetLevel: 5, needsHighSpeedNet: false,
    // LIFESTYLE/MOBILITY CRITERIA
    walkabilityScore: 7, transport24_7: false, needsMobilityAccess: false,
    // COMMUNITY/SOCIAL CRITERIA
    communalFocus: 6, localBusinessDensity: 8,
    // SPECIFIC AMENITIES CRITERIA
    isPetFriendly: false, culturalGastronomic: 7, eliteAmenities: false,
  };

  get isFormValid(): boolean {
    return true; // Simple validation
  }

  // Submit logic: Starts the search and then navigates to results page
  onSubmit(): void {
    // 1. Start the search (asynchronous)
    this.recommendationService.search(this.criteria);

    // 2. Navigate immediately to results page.
    // The results page (ResultsComponent) will handle showing the spinner
    // while 'isLoading' is true.
    this.router.navigate(['/results']);
  }

  // --- GETTERS FOR LABELS (translations) ---

  get noiseLabel(): string {
    if (this.criteria.noiseTolerance < 3) return 'Complete Silence (1-2)';
    if (this.criteria.noiseTolerance > 7) return 'Very Loud (8-10)';
    return 'Medium Tolerance (3-7)';
  }

  get densityLabel(): string {
    if (this.criteria.urbanDensity < 3) return 'Nature/Rural (1-2)';
    if (this.criteria.urbanDensity > 7) return 'Urban/Dense (8-10)';
    return 'Residential (3-7)';
  }

  get safetyLabel(): string {
    if (this.criteria.safetyPriority < 3) return 'Privacy/Low (1-2)';
    if (this.criteria.safetyPriority > 7) return 'Maximum Security (8-10)';
    return 'Standard Security (3-7)';
  }

  get walkabilityLabel(): string {
    if (this.criteria.walkabilityScore < 3) return 'Car Required (1-2)';
    if (this.criteria.walkabilityScore > 7) return 'Highly Walkable (8-10)';
    return 'Mixed Transport (3-7)';
  }
}
