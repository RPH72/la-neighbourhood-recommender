import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { SearchCriteria } from '../models/search-criteria'; // <--- CAMBIO AQUÍ

export interface ZoneResult {
  id: string;
  name: string;
  coordinates: [number, number];
  score: number;
  justification: {
    noiseLevel: string;
    amenitiesFound: string[];
    safetyIndex: string;
  };
}

@Injectable({
  providedIn: 'root'
})
export class RecommendationService {
  private http = inject(HttpClient);

  // Asegúrate de que coincide con tu puerto de Node.js
  private apiUrl = 'http://localhost:3000/api/recommend';

  // Signals de estado
  public results = signal<ZoneResult[]>([]);
  public isLoading = signal<boolean>(false);
  public hasSearched = signal<boolean>(false);

  search(criteria: SearchCriteria): void {
    this.isLoading.set(true);
    this.hasSearched.set(true);
    this.results.set([]);

    console.log('🚀 Enviando datos al Backend Node.js:', criteria);

    this.http.post<ZoneResult[]>(this.apiUrl, criteria).subscribe({
      next: (data) => {
        console.log('✅ Respuesta del Backend:', data);
        this.results.set(data);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('❌ Error conectando con el Backend:', err);
        this.isLoading.set(false);
      }
    });
  }
}
