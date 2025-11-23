import { Component, inject, effect, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { RecommendationService } from '../../../services/recommendation';
import * as L from 'leaflet';

// Definimos una interfaz simple para las coordenadas de la zona
interface ZoneLocation {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
}

@Component({
  selector: 'app-results',
  imports: [CommonModule],
  templateUrl: './results.html',
  standalone: true
})
export class Results implements OnInit {
  private recommendationService = inject(RecommendationService);
  private router = inject(Router);

  isLoading = this.recommendationService.isLoading;
  results = this.recommendationService.results;
  hasSearched = this.recommendationService.hasSearched;

  // Estado para manejar la ubicación seleccionada y el mapa
  selectedLocation = signal<ZoneLocation | null>(null);
  // NUEVA SEÑAL: Controla si el modal del mapa está abierto
  isMapModalOpen = signal(false);

  private map: L.Map | undefined;
  private marker: L.Marker | undefined;

  // Ya no necesitamos la lógica de inicialización en el effect
  constructor() {
    effect(() => {
      // Si quieres mantener la lógica de seleccionar el primer resultado automáticamente
      const currentResults = this.results();
      const currentSelection = this.selectedLocation();
      if (currentResults.length > 0 && !currentSelection) {
        const firstResult = currentResults[0];
        // Solo pre-seleccionamos el dato, no inicializamos el mapa.
        this.selectedLocation.set({
            id: firstResult.id,
            name: firstResult.name,
            latitude: 34.0522 + (Math.random() * 0.1 - 0.05),
            longitude: -118.2437 + (Math.random() * 0.1 - 0.05)
        });
      }
    });
  }

  // Eliminamos initializeMap de ngOnInit, ahora todo está en onLocationClick
  ngOnInit(): void { }

  // Inicializa el mapa de Leaflet
  initializeMap(location: ZoneLocation): void {
    // Si ya existe un mapa, lo destruimos para inicializar uno nuevo en el modal
    if (this.map) {
        this.map.remove();
        this.map = undefined;
    }

    // IMPORTANTE: Esperar a que el modal se haya abierto y el div#map exista en el DOM.
    setTimeout(() => {
        const mapElement = document.getElementById('map');

        if (mapElement) {
            const latLng: L.LatLngExpression = [location.latitude, location.longitude];

            // 1. Inicializar el mapa
            this.map = L.map('map').setView(latLng, 14);

            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                maxZoom: 19,
                attribution: '&copy; <a href="http://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            }).addTo(this.map);

            // 2. Colocar el marcador
            this.marker = L.marker(latLng)
                .addTo(this.map)
                .bindPopup(`<b>${location.name}</b><br>Ubicación Sugerida.`)
                .openPopup();

            // 3. Forzar el refresco de tamaño, esencial para modales/popups
            this.map.invalidateSize();
        } else {
            console.error('El div#map no fue encontrado en el DOM para inicialización.');
        }
    }, 0);
  }

  // Función que se llama al hacer clic en una zona de resultado
  onLocationClick(zone: any): void {
    // 1. Creamos la ubicación (usando la lógica de coordenadas aleatorias para la demo)
    const location: ZoneLocation = {
        id: zone.id,
        name: zone.name,
        // Usamos lógica aleatoria ya que las coordenadas no vienen en el objeto 'zone'
        latitude: 34.0522 + (Math.random() * 0.1 - 0.05),
        longitude: -118.2437 + (Math.random() * 0.1 - 0.05)
    };

    // 2. Establecer la ubicación seleccionada
    this.selectedLocation.set(location);

    // 3. Abrir el modal
    this.isMapModalOpen.set(true);

    // 4. Inicializar el mapa DENTRO del modal
    this.initializeMap(location);
  }

  // Función para cerrar el modal
  closeMapModal(): void {
    this.isMapModalOpen.set(false);
    // Opcional: Destruir la instancia de Leaflet cuando se cierra el modal
    if (this.map) {
        this.map.remove();
        this.map = undefined;
    }
  }

  // Función para volver al formulario
  navigateToForm(): void {
    this.router.navigate(['/form']);
  }
}
