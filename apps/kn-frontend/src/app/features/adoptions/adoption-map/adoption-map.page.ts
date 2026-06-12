import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild, signal } from '@angular/core';
import { Map, Marker, NavigationControl, Popup } from 'maplibre-gl';

interface AdoptionMapPoint {
  name: string;
  city: string;
  coordinates: [number, number];
}

@Component({
  selector: 'app-adoption-map-page',
  templateUrl: './adoption-map.page.html',
})
export class AdoptionMapPage implements AfterViewInit, OnDestroy {
  @ViewChild('mapContainer', { static: true }) private readonly mapContainer!: ElementRef<HTMLDivElement>;

  protected readonly mapStatus = signal('Ładowanie mapy...');
  private map?: Map;
  private readonly points: AdoptionMapPoint[] = [
    { name: 'Pola i Tola', city: 'Warszawa', coordinates: [21.0122, 52.2297] },
    { name: 'Mietek', city: 'Kraków', coordinates: [19.9445, 50.0497] },
    { name: 'Luna', city: 'Poznań', coordinates: [16.9252, 52.4064] },
  ];

  ngAfterViewInit(): void {
    this.map = new Map({
      container: this.mapContainer.nativeElement,
      center: [19.1451, 51.9194],
      zoom: 5.2,
      style: {
        version: 8,
        sources: {
          openStreetMap: {
            type: 'raster',
            tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
            tileSize: 256,
            attribution: '© OpenStreetMap contributors',
          },
        },
        layers: [
          {
            id: 'openStreetMap',
            type: 'raster',
            source: 'openStreetMap',
          },
        ],
      },
    });

    this.map.addControl(new NavigationControl({ showCompass: false }), 'top-right');
    this.map.once('load', () => {
      this.mapStatus.set('');
      this.addMarkers();
    });
    this.map.on('error', () => {
      this.mapStatus.set('Nie udało się pobrać kafelków mapy. Sprawdź połączenie z internetem.');
    });
  }

  ngOnDestroy(): void {
    this.map?.remove();
  }

  private addMarkers(): void {
    if (!this.map) {
      return;
    }

    this.points.forEach((point) => {
      const popupContent = document.createElement('div');
      const title = document.createElement('strong');
      const city = document.createElement('span');
      title.textContent = point.name;
      city.textContent = point.city;
      popupContent.className = 'adoption-map-popup';
      popupContent.append(title, city);

      new Marker({ color: '#1f7a3f' })
        .setLngLat(point.coordinates)
        .setPopup(new Popup({ offset: 22 }).setDOMContent(popupContent))
        .addTo(this.map!);
    });
  }
}
