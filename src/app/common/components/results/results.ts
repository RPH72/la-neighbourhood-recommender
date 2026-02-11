import { Component, inject, effect, signal, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { RecommendationService } from '../../../services/recommendation';
import * as L from 'leaflet';

/**
 * Fix for Leaflet marker icons in Angular
 * Uses CDN assets to ensure markers render correctly
 */
const iconDefault = L.icon({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});
L.Marker.prototype.options.icon = iconDefault;

interface ZoneLocation {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
}

@Component({
  selector: 'app-results',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './results.html'
})
export class Results implements OnInit, OnDestroy {
  private recommendationService = inject(RecommendationService);
  private router = inject(Router);

  // Service state signals
  isLoading = this.recommendationService.isLoading;
  results = this.recommendationService.results;
  hasSearched = this.recommendationService.hasSearched;

  // UI state signals
  selectedLocation = signal<ZoneLocation | null>(null);
  isMapModalOpen = signal(false);

  private map: L.Map | undefined;

  constructor() {
    /**
     * Effect to auto-select the first result if none is selected
     */
    effect(() => {
      const currentResults = this.results();
      if (currentResults.length > 0 && !this.selectedLocation()) {
        const first = currentResults[0];
        this.selectedLocation.set({
          id: first.id,
          name: first.name,
          latitude: first.coordinates ? first.coordinates[0] : 34.0522,
          longitude: first.coordinates ? first.coordinates[1] : -118.2437
        });
      }
    });
  }

  ngOnInit(): void {}

  /**
   * Cleanup map on component destruction to prevent memory leaks
   */
  ngOnDestroy(): void {
    this.destroyMap();
  }

  /**
   * Initializes Leaflet map. 
   * Uses setTimeout to ensure the #map div is ready after modal opens.
   */
  private initializeMap(location: ZoneLocation): void {
    this.destroyMap();

    // Small delay for modal animation and DOM readiness
    setTimeout(() => {
      const mapElement = document.getElementById('map');
      
      if (mapElement) {
        this.map = L.map('map', {
            zoomControl: true,
            attributionControl: false
        }).setView([location.latitude, location.longitude], 14);

        // Map layer (Light style)
        L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
          maxZoom: 19
        }).addTo(this.map);

        // Add location marker
        L.marker([location.latitude, location.longitude])
          .addTo(this.map)
          .bindPopup(`<b>${location.name}</b><br>Suggested Neighborhood.`)
          .openPopup();

        // Refresh size to fix rendering issues in dynamic containers
        setTimeout(() => this.map?.invalidateSize(), 100);

      } else {
        console.error('Map container #map not found');
      }
    }, 200);
  }

  /**
   * Triggered when a result card is clicked
   */
  onLocationClick(zone: any): void {
    const location: ZoneLocation = {
      id: zone.id,
      name: zone.name,
      latitude: zone.coordinates ? zone.coordinates[0] : 34.0522 + (Math.random() * 0.01),
      longitude: zone.coordinates ? zone.coordinates[1] : -118.2437 + (Math.random() * 0.01)
    };

    this.selectedLocation.set(location);
    this.isMapModalOpen.set(true);
    this.initializeMap(location);
  }

  /**
   * Closes modal and clears map instance
   */
  closeMapModal(): void {
    this.isMapModalOpen.set(false);
    this.destroyMap();
  }

  /**
   * Safe map removal
   */
  private destroyMap(): void {
    if (this.map) {
      this.map.remove();
      this.map = undefined;
    }
  }

  navigateToForm(): void {
    this.router.navigate(['/form']);
  }
}