import { Component, inject, effect, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { RecommendationService } from '../../../services/recommendation';
import * as L from 'leaflet';

// Define a simple interface for zone coordinates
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

  // State to manage selected location and map
  selectedLocation = signal<ZoneLocation | null>(null);
  // NEW SIGNAL: Controls if the map modal is open
  isMapModalOpen = signal(false);

  private map: L.Map | undefined;
  private marker: L.Marker | undefined;

  // We don't need initialization logic in the effect anymore
  constructor() {
    effect(() => {
      // If you want to keep the logic to auto-select the first result
      const currentResults = this.results();
      const currentSelection = this.selectedLocation();
      if (currentResults.length > 0 && !currentSelection) {
        const firstResult = currentResults[0];
        // Just pre-select the data, don't initialize the map.
        this.selectedLocation.set({
            id: firstResult.id,
            name: firstResult.name,
            latitude: 34.0522 + (Math.random() * 0.1 - 0.05),
            longitude: -118.2437 + (Math.random() * 0.1 - 0.05)
        });
      }
    });
  }

  // We removed initializeMap from ngOnInit, now everything is in onLocationClick
  ngOnInit(): void { }

  // Initializes the Leaflet map
  initializeMap(location: ZoneLocation): void {
    // If a map already exists, destroy it to initialize a new one in the modal
    if (this.map) {
        this.map.remove();
        this.map = undefined;
    }

    // IMPORTANT: Wait for the modal to open and the div#map to exist in the DOM.
    setTimeout(() => {
        const mapElement = document.getElementById('map');

        if (mapElement) {
            const latLng: L.LatLngExpression = [location.latitude, location.longitude];

            // 1. Initialize the map
            this.map = L.map('map').setView(latLng, 14);

            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                maxZoom: 19,
                attribution: '&copy; <a href="http://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            }).addTo(this.map);

            // 2. Place the marker
            this.marker = L.marker(latLng)
                .addTo(this.map)
                .bindPopup(`<b>${location.name}</b><br>Suggested Location.`)
                .openPopup();

            // 3. Force size refresh, essential for modals/popups
            this.map.invalidateSize();
        } else {
            console.error('The div#map was not found in the DOM for initialization.');
        }
    }, 0);
  }

  // Function called when clicking on a result zone
  onLocationClick(zone: any): void {
    // 1. Create the location (using random coordinate logic for demo)
    const location: ZoneLocation = {
        id: zone.id,
        name: zone.name,
        // We use random logic since coordinates don't come in the 'zone' object
        latitude: 34.0522 + (Math.random() * 0.1 - 0.05),
        longitude: -118.2437 + (Math.random() * 0.1 - 0.05)
    };

    // 2. Set the selected location
    this.selectedLocation.set(location);

    // 3. Open the modal
    this.isMapModalOpen.set(true);

    // 4. Initialize the map INSIDE the modal
    this.initializeMap(location);
  }

  // Function to close the modal
  closeMapModal(): void {
    this.isMapModalOpen.set(false);
    // Optional: Destroy the Leaflet instance when closing the modal
    if (this.map) {
        this.map.remove();
        this.map = undefined;
    }
  }

  // Function to go back to the form
  navigateToForm(): void {
    this.router.navigate(['/form']);
  }
}
