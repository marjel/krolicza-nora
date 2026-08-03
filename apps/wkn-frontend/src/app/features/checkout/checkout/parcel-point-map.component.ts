import { AfterViewInit, Component, ElementRef, OnDestroy, output, viewChild } from '@angular/core';
import { Map, Marker, NavigationControl } from 'maplibre-gl';

export interface ParcelPoint { id: string; carrier: 'INPOST' | 'DPD' | 'POCZTA'; name: string; address: string; lng: number; lat: number; }
const POINTS: ParcelPoint[] = [
  { id: 'WAW01M', carrier: 'INPOST', name: 'Paczkomat WAW01M', address: 'ul. Marszałkowska 1, Warszawa', lng: 21.0122, lat: 52.2297 },
  { id: 'DPD-WAW-12', carrier: 'DPD', name: 'DPD Pickup', address: 'ul. Świętokrzyska 20, Warszawa', lng: 21.006, lat: 52.235 },
  { id: 'POCZTA-001', carrier: 'POCZTA', name: 'Pocztex Punkt', address: 'ul. Nowy Świat 6, Warszawa', lng: 21.021, lat: 52.231 },
];

@Component({
  selector: 'app-parcel-point-map',
  template: `<div #map class="parcel-map" aria-label="Mapa punktów odbioru"></div><div class="parcel-point-list">@for(point of points;track point.id){<button type="button" (click)="select(point)"><span class="carrier-logo">{{carrierLabel(point.carrier)}}</span><span><strong>{{point.name}}</strong><small>{{point.address}}</small></span></button>}</div>`,
  styles: [`:host{display:grid;gap:.75rem}.parcel-map{height:22rem;border:var(--line-card)}.parcel-point-list{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.5rem}.parcel-point-list button{display:flex;align-items:center;gap:.6rem;border:1px dashed var(--color-primary);background:var(--color-card);color:var(--color-text);padding:.6rem;text-align:left}.parcel-point-list small{display:block;color:var(--color-text-muted)}.carrier-logo{display:grid;width:2.5rem;height:2.5rem;place-items:center;border-radius:50%!important;background:var(--color-primary);color:var(--color-on-primary);font-size:.58rem;font-weight:700}@media(max-width:45rem){.parcel-point-list{grid-template-columns:1fr}.parcel-map{height:18rem}}`],
})
export class ParcelPointMapComponent implements AfterViewInit, OnDestroy {
  readonly pointSelected = output<ParcelPoint>();
  protected readonly points = POINTS;
  private readonly mapElement = viewChild.required<ElementRef<HTMLDivElement>>('map');
  private map?: Map;
  private resizeObserver?: ResizeObserver;

  ngAfterViewInit(): void {
    const container = this.mapElement().nativeElement;
    this.map = new Map({ container, style: 'https://tiles.openfreemap.org/styles/positron', center: [21.0122, 52.2297], zoom: 11, dragRotate: false, pitchWithRotate: false });
    this.map.dragRotate.disable();
    this.map.touchZoomRotate.disableRotation();
    this.map.addControl(new NavigationControl({ showCompass: false }), 'top-right');
    this.resizeObserver = new ResizeObserver(() => this.map?.resize());
    this.resizeObserver.observe(container);
    requestAnimationFrame(() => this.map?.resize());
    for (const point of POINTS) this.addMarker(point);
  }
  ngOnDestroy(): void { this.resizeObserver?.disconnect(); this.map?.remove(); }
  protected carrierLabel(carrier: ParcelPoint['carrier']): string { return carrier === 'POCZTA' ? 'Pocztex' : carrier === 'INPOST' ? 'InPost' : 'DPD'; }
  protected select(point: ParcelPoint): void { this.pointSelected.emit(point); this.map?.flyTo({ center: [point.lng, point.lat], zoom: 14, duration: 700 }); }
  private addMarker(point: ParcelPoint): void {
    const marker = document.createElement('button'); marker.type = 'button'; marker.className = 'checkout-map-marker'; marker.title = `${point.name}, ${point.address}`;
    const logo = document.createElement('span'); logo.textContent = this.carrierLabel(point.carrier); marker.append(logo); marker.addEventListener('click', () => this.select(point));
    new Marker({ element: marker, anchor: 'bottom' }).setLngLat([point.lng, point.lat]).addTo(this.map!);
  }
}
