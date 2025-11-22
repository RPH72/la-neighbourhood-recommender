import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { SearchCriteria } from '../models/search-criteria'; // Asumimos esta ruta

/**
 * Interface que representa la estructura de justificación detallada
 * generada por el backend (server.js).
 */
export interface Justification {
  score: string; // Ejemplo: "Puntuación de Coincidencia: 85%"
  matchSummary: string[]; // Resumen de los criterios que mejor coincidieron
  mismatchSummary: string[]; // Resumen de los criterios que peor coincidieron
  binaryMatches: string[]; // Estado de los filtros obligatorios (Ej: "✅ Mascota OK")
}

/**
 * Interface que representa el resultado final retornado por la API.
 */
export interface ZoneResult {
  id: string;
  name: string;
  coordinates: [number, number]; // [lat, lng]
  score: number;
  justification: Justification; // Usa la nueva interfaz de justificación
}

@Injectable({
  providedIn: 'root'
})
export class RecommendationService {
  private http = inject(HttpClient);

  // Asegúrate de que esta URL coincida con el puerto de tu servidor Node.js
  private apiUrl = 'http://localhost:3000/api/recommend';

  public results = signal<ZoneResult[]>([]);
  public isLoading = signal<boolean>(false);
  public hasSearched = signal<boolean>(false);

  /**
   * Envía los criterios del cliente al backend para obtener recomendaciones.
   * @param criteria El perfil de búsqueda del cliente.
   */
  search(criteria: SearchCriteria): void {
    this.isLoading.set(true);
    this.hasSearched.set(true);
    this.results.set([]);

    console.log('🚀 Enviando criterios al Motor de Recomendación (Node.js):', criteria);

    // El tipo de respuesta se establece como ZoneResult[] para asegurar la tipificación
    this.http.post<ZoneResult[]>(this.apiUrl, criteria).subscribe({
      next: (data) => {
        console.log('✅ Resultados recibidos del Backend:', data);
        this.results.set(data);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('❌ Error conectando con el Backend o al procesar la respuesta:', err);
        // Opcional: Podrías añadir un mensaje de error visible para el usuario aquí.
        this.isLoading.set(false);
      }
    });
  }
}
