import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_AUTOCOMPLETE_DEFAULT_OPTIONS, MatAutocompleteModule, MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Map, Marker, NavigationControl, Popup, StyleSpecification } from 'maplibre-gl';
import { switchMap } from 'rxjs';

import { AuthStore } from '../../../core/auth.store';
import { AdoptionListing, AnimalOrganization } from '../../../core/cms-content';
import { CmsRefreshService } from '../../../core/cms-refresh.service';
import { ContentApiService } from '../../../core/content-api.service';
import { ContextCmsEditorService } from '../../admin/context-cms-editor/context-cms-editor.service';
import { organizationCmsPath } from '../../admin/context-cms-editor/cms-context.models';

type OrganizationType = AnimalOrganization['type'];

interface ProvinceOption {
  label: string;
  value: string;
  center: [number, number];
  zoom: number;
}

type MapStyleKey = 'street' | 'terrain' | 'light';

interface MapStyleOption {
  label: string;
  value: MapStyleKey;
}

interface SearchSuggestion {
  kind: 'adoption' | 'organization' | 'province' | 'city';
  label: string;
  description: string;
  details: string[];
  value: string;
}

type MapMarkerPoint =
  | {
      kind: 'organization';
      key: string;
      coordinates: [number, number];
      organization: AnimalOrganization;
    }
  | {
      kind: 'adoption';
      key: string;
      coordinates: [number, number];
      listing: AdoptionListing;
    };

@Component({
  selector: 'app-adoption-map-page',
  imports: [FormsModule, MatAutocompleteModule, MatButtonModule, MatCheckboxModule, MatFormFieldModule, MatIconModule, MatInputModule, MatSelectModule],
  providers: [
    {
      provide: MAT_AUTOCOMPLETE_DEFAULT_OPTIONS,
      useValue: {
        overlayPanelClass: 'adoption-map-autocomplete-overlay',
      },
    },
  ],
  templateUrl: './adoption-map.page.html',
})
export class AdoptionMapPage implements AfterViewInit, OnDestroy {
  @ViewChild('mapContainer', { static: true }) private readonly mapContainer!: ElementRef<HTMLDivElement>;

  private readonly contentApi = inject(ContentApiService);
  private readonly auth = inject(AuthStore);
  private readonly cmsEditor = inject(ContextCmsEditorService);
  private readonly cmsRefresh = inject(CmsRefreshService);
  private readonly polandCenter: [number, number] = [19.1451, 52.05];
  private readonly polandBounds: [[number, number], [number, number]] = [[13.0, 48.5], [25.3, 55.4]];

  protected readonly mapStatus = signal('Ładowanie mapy...');
  protected readonly selectedProvince = signal('polska');
  protected readonly selectedMapStyle = signal<MapStyleKey>('street');
  protected readonly cityQuery = signal('');
  protected readonly searchQuery = signal('');
  protected readonly acceptsRabbitsOnly = signal(false);
  protected readonly showAdoptions = signal(true);
  protected readonly showAssociations = signal(true);
  protected readonly showFoundations = signal(true);
  protected readonly showFosterHomes = signal(true);
  protected readonly adoptions = toSignal(this.contentApi.getAdoptions(), {
    initialValue: { eyebrow: 'Adopcje', title: 'Adopcje', body: '', listings: [] },
  });
  protected readonly organizations = toSignal(toObservable(this.cmsRefresh.revision).pipe(
    switchMap(() => this.contentApi.getOrganizations()),
  ), {
    initialValue: [] as AnimalOrganization[],
  });

  protected readonly mapStyles: MapStyleOption[] = [
    { label: 'Street', value: 'street' },
    { label: 'Terrain', value: 'terrain' },
    { label: 'Light', value: 'light' },
  ];

  protected readonly provinces: ProvinceOption[] = [
    { label: 'Cała Polska', value: 'polska', center: this.polandCenter, zoom: 4.8 },
    { label: 'Dolnośląskie', value: 'dolnoslaskie', center: [16.939, 51.108], zoom: 7.4 },
    { label: 'Kujawsko-pomorskie', value: 'kujawsko-pomorskie', center: [18.604, 53.013], zoom: 7.2 },
    { label: 'Lubelskie', value: 'lubelskie', center: [22.568, 51.246], zoom: 7.2 },
    { label: 'Lubuskie', value: 'lubuskie', center: [15.506, 52.227], zoom: 7.3 },
    { label: 'Łódzkie', value: 'lodzkie', center: [19.456, 51.759], zoom: 7.3 },
    { label: 'Małopolskie', value: 'malopolskie', center: [20.005, 50.061], zoom: 7.4 },
    { label: 'Mazowieckie', value: 'mazowieckie', center: [21.012, 52.23], zoom: 7 },
    { label: 'Opolskie', value: 'opolskie', center: [17.921, 50.675], zoom: 7.6 },
    { label: 'Podkarpackie', value: 'podkarpackie', center: [22.004, 50.041], zoom: 7.3 },
    { label: 'Podlaskie', value: 'podlaskie', center: [23.168, 53.132], zoom: 7.1 },
    { label: 'Pomorskie', value: 'pomorskie', center: [18.646, 54.352], zoom: 7.2 },
    { label: 'Śląskie', value: 'slaskie', center: [19.023, 50.264], zoom: 7.5 },
    { label: 'Świętokrzyskie', value: 'swietokrzyskie', center: [20.628, 50.866], zoom: 7.6 },
    { label: 'Warmińsko-mazurskie', value: 'warminsko-mazurskie', center: [20.48, 53.778], zoom: 7.1 },
    { label: 'Wielkopolskie', value: 'wielkopolskie', center: [16.925, 52.406], zoom: 7.2 },
    { label: 'Zachodniopomorskie', value: 'zachodniopomorskie', center: [14.553, 53.428], zoom: 7.2 },
  ];

  private readonly cityCoordinates: Record<string, [number, number]> = {
    bialystok: [23.1688, 53.1325], bydgoszcz: [18.0084, 53.1235], gdansk: [18.6466, 54.352], gorzow: [15.2369, 52.7368], katowice: [19.0238, 50.2649], kielce: [20.6286, 50.8661], krakow: [19.9445, 50.0497], lodz: [19.455, 51.7592], lublin: [22.5684, 51.2465], olsztyn: [20.4801, 53.7784], opole: [17.9213, 50.6751], poznan: [16.9252, 52.4064], rzeszow: [22.0047, 50.0412], szczecin: [14.5528, 53.4285], torun: [18.5984, 53.0138], warszawa: [21.0122, 52.2297], wroclaw: [17.0385, 51.1079], zielona: [15.5062, 51.9356],
  };

  protected readonly cityOptions = [
    { label: 'Bia\u0142ystok', value: 'bialystok' },
    { label: 'Bydgoszcz', value: 'bydgoszcz' },
    { label: 'Gda\u0144sk', value: 'gdansk' },
    { label: 'Gorz\u00f3w Wielkopolski', value: 'gorzow' },
    { label: 'Katowice', value: 'katowice' },
    { label: 'Kielce', value: 'kielce' },
    { label: 'Krak\u00f3w', value: 'krakow' },
    { label: '\u0141\u00f3d\u017a', value: 'lodz' },
    { label: 'Lublin', value: 'lublin' },
    { label: 'Olsztyn', value: 'olsztyn' },
    { label: 'Opole', value: 'opole' },
    { label: 'Pozna\u0144', value: 'poznan' },
    { label: 'Rzesz\u00f3w', value: 'rzeszow' },
    { label: 'Szczecin', value: 'szczecin' },
    { label: 'Toru\u0144', value: 'torun' },
    { label: 'Warszawa', value: 'warszawa' },
    { label: 'Wroc\u0142aw', value: 'wroclaw' },
    { label: 'Zielona G\u00f3ra', value: 'zielona' },
  ];

  private map?: Map;
  private mapResizeObserver?: ResizeObserver;
  private readonly markers: Marker[] = [];
  private mapLoaded = false;

  protected readonly markerCount = computed(() => this.filteredOrganizations().length + this.filteredAdoptions().length);
  protected readonly searchResultsCount = computed(() => this.markerCount());
  protected readonly searchSuggestions = computed(() => {
    const query = this.slug(this.searchQuery());
    if (!query) return this.defaultSearchSuggestions();

    return [
      ...this.adoptionSearchSuggestions(),
      ...this.organizationSearchSuggestions(),
      ...this.provinceSearchSuggestions(),
      ...this.citySearchSuggestions(),
    ]
      .filter((option) => this.slug([option.label, option.description, option.value, ...option.details].join(' ')).includes(query))
      .slice(0, 12);
  });

  private readonly filteredOrganizations = computed(() => this.organizations().filter((organization) => {
    if (this.acceptsRabbitsOnly() && !organization.acceptsRabbits) return false;
    if (organization.type === 'foundation' && !this.showFoundations()) return false;
    if (organization.type === 'association' && !this.showAssociations()) return false;
    if (organization.type === 'foster-home' && !this.showFosterHomes()) return false;
    return this.matchesOrganizationSearch(organization);
  }));

  private readonly filteredAdoptions = computed(() => this.showAdoptions() ? this.adoptions().listings.filter((listing) => this.matchesAdoptionSearch(listing)) : []);

  constructor() {
    effect(() => {
      this.acceptsRabbitsOnly();
      this.searchQuery();
      this.showAdoptions();
      this.showAssociations();
      this.showFoundations();
      this.showFosterHomes();
      this.adoptions().listings.length;
      this.organizations().length;
      this.auth.isAdmin();
      this.renderMarkers();
    });
  }

  ngAfterViewInit(): void {
    this.map = new Map({
      container: this.mapContainer.nativeElement,
      center: this.polandCenter,
      zoom: 5,
      minZoom: 3.6,
      maxBounds: this.polandBounds,
      dragRotate: false,
      pitchWithRotate: false,
      style: {
        version: 8,
        sources: { openStreetMap: { type: 'raster', tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'], tileSize: 256, attribution: '© OpenStreetMap contributors' } },
        layers: [{ id: 'openStreetMap', type: 'raster', source: 'openStreetMap' }],
      },
    });

    this.map.dragRotate.disable();
    this.map.touchZoomRotate.disableRotation();
    this.map.addControl(new NavigationControl({ showCompass: false }), 'top-right');
    this.mapResizeObserver = new ResizeObserver(() => this.map?.resize());
    this.mapResizeObserver.observe(this.mapContainer.nativeElement);
    requestAnimationFrame(() => this.map?.resize());
    this.map.once('load', () => {
      this.mapLoaded = true;
      this.mapStatus.set('');
      this.fitPoland();
      this.renderMarkers();
    });
    this.map.on('error', () => this.mapStatus.set('Nie udało się pobrać kafelków mapy. Sprawdź połączenie z internetem.'));
  }

  ngOnDestroy(): void {
    this.clearMarkers();
    this.mapResizeObserver?.disconnect();
    this.map?.remove();
  }

  protected selectProvince(value: string): void {
    this.selectedProvince.set(value);
    const province = this.provinces.find((entry) => entry.value === value);
    if (!province) return;
    if (province.value === 'polska') {
      this.fitPoland(700);
      return;
    }
    this.map?.flyTo({ center: province.center, zoom: province.zoom, duration: 700 });
  }

  protected showAll(): void {
    this.selectedProvince.set('polska');
    this.map?.easeTo({ pitch: 0, bearing: 0, duration: 350 });
    this.fitPoland(700);
  }

  protected setMapStyle(value: MapStyleKey): void {
    this.selectedMapStyle.set(value);
    if (!this.map) return;
    this.map.setStyle(this.mapStyleDefinition(value));
  }

  protected searchCity(): void {
    const query = this.slug(this.cityQuery());
    const coordinates = this.cityCoordinates[query] ?? this.cityCoordinates[query.split('-')[0]];
    if (coordinates) { this.map?.flyTo({ center: coordinates, zoom: 11, duration: 700 }); this.mapStatus.set(''); return; }
    this.mapStatus.set('Nie znaleziono miasta w prototypowej liście. Wybierz województwo albo wpisz miasto wojewódzkie.');
  }

  protected searchMap(): void {
    const query = this.slug(this.searchQuery());
    if (!query) {
      this.showAll();
      return;
    }

    const cityCoordinates = this.cityCoordinates[query] ?? this.cityCoordinates[query.split('-')[0]];
    if (cityCoordinates) {
      this.map?.flyTo({ center: cityCoordinates, zoom: 11, duration: 700 });
      this.mapStatus.set('');
      return;
    }

    const organization = this.filteredOrganizations()[0];
    if (organization) {
      this.map?.flyTo({ center: this.coordinatesForOrganization(organization), zoom: 11, duration: 700 });
      this.mapStatus.set('');
      return;
    }

    const adoption = this.filteredAdoptions()[0];
    if (adoption) {
      this.map?.flyTo({ center: this.coordinatesForListing(adoption), zoom: 11, duration: 700 });
      this.mapStatus.set('');
      return;
    }

    this.mapStatus.set('Nie znaleziono punktu na mapie dla podanej frazy.');
  }

  protected onSearchInputChange(value: string | SearchSuggestion): void {
    this.searchQuery.set(typeof value === 'string' ? value : value.label);
  }

  protected selectSearchSuggestion(event: MatAutocompleteSelectedEvent): void {
    const option = event.option.value as SearchSuggestion;
    this.searchQuery.set(option.label);
    this.mapStatus.set('');

    if (option.kind === 'province') {
      this.selectProvince(option.value);
      return;
    }

    if (option.kind === 'city') {
      const coordinates = this.cityCoordinates[option.value];
      if (coordinates) this.map?.flyTo({ center: coordinates, zoom: 11, duration: 700 });
      return;
    }

    if (option.kind === 'organization') {
      const organization = this.organizations().find((entry) => entry.slug === option.value);
      if (organization) this.map?.flyTo({ center: this.coordinatesForOrganization(organization), zoom: 11, duration: 700 });
      return;
    }

    const adoption = this.adoptions().listings.find((entry) => entry.slug === option.value);
    if (adoption) this.map?.flyTo({ center: this.coordinatesForListing(adoption), zoom: 11, duration: 700 });
  }

  protected displaySearchSuggestion(value: SearchSuggestion | string | null): string {
    return typeof value === 'string' ? value : value?.label ?? '';
  }

  private defaultSearchSuggestions(): SearchSuggestion[] {
    return [
      ...this.adoptionSearchSuggestions().slice(0, 4),
      ...this.organizationSearchSuggestions().slice(0, 4),
      ...this.provinceSearchSuggestions().slice(0, 2),
      ...this.citySearchSuggestions().slice(0, 2),
    ];
  }

  private adoptionSearchSuggestions(): SearchSuggestion[] {
    if (!this.showAdoptions()) return [];

    return this.adoptions().listings.map((listing) => ({
      kind: 'adoption' as const,
      label: this.readableText(listing.names.join(', ') || listing.title),
      description: this.suggestionDetails('kr\u00f3liki do adopcji', listing.location, listing.organization).join(' '),
      details: this.suggestionDetails('kr\u00f3liki do adopcji', listing.location, listing.organization),
      value: listing.slug,
    }));
  }

  private organizationSearchSuggestions(): SearchSuggestion[] {
    return this.organizations()
      .filter((organization) => {
        if (this.acceptsRabbitsOnly() && !organization.acceptsRabbits) return false;
        if (organization.type === 'foundation' && !this.showFoundations()) return false;
        if (organization.type === 'association' && !this.showAssociations()) return false;
        if (organization.type === 'foster-home' && !this.showFosterHomes()) return false;
        return true;
      })
      .map((organization) => ({
        kind: 'organization' as const,
        label: this.readableText(organization.name),
        description: this.suggestionDetails(this.organizationTypeLabel(organization.type), organization.city, this.regionLabel(organization.region)).join(' '),
        details: this.suggestionDetails(this.organizationTypeLabel(organization.type), organization.city, this.regionLabel(organization.region)),
        value: organization.slug,
      }));
  }

  private suggestionDetails(...values: Array<string | null | undefined>): string[] {
    return values.map((value) => this.readableText(value)).filter((value) => value.length > 0);
  }

  private provinceSearchSuggestions(): SearchSuggestion[] {
    return this.provinces.map((province) => ({
      kind: 'province' as const,
      label: this.provinceLabel(province.value),
      description: this.provinceLabel(province.value),
      details: [],
      value: province.value,
    }));
  }

  private citySearchSuggestions(): SearchSuggestion[] {
    return this.cityOptions.map((city) => ({
      kind: 'city' as const,
      label: city.label,
      description: city.label,
      details: [],
      value: city.value,
    }));
  }

  protected provinceLabel(value: string): string {
    const labels: Record<string, string> = {
      polska: 'Ca\u0142a Polska',
      dolnoslaskie: 'Dolno\u015bl\u0105skie',
      'kujawsko-pomorskie': 'Kujawsko-pomorskie',
      lubelskie: 'Lubelskie',
      lubuskie: 'Lubuskie',
      lodzkie: '\u0141\u00f3dzkie',
      malopolskie: 'Ma\u0142opolskie',
      mazowieckie: 'Mazowieckie',
      opolskie: 'Opolskie',
      podkarpackie: 'Podkarpackie',
      podlaskie: 'Podlaskie',
      pomorskie: 'Pomorskie',
      slaskie: '\u015al\u0105skie',
      swietokrzyskie: '\u015awi\u0119tokrzyskie',
      'warminsko-mazurskie': 'Warmi\u0144sko-mazurskie',
      wielkopolskie: 'Wielkopolskie',
      zachodniopomorskie: 'Zachodniopomorskie',
    };

    return labels[value] ?? value;
  }

  private renderMarkers(): void {
    if (!this.map || !this.mapLoaded) return;
    this.clearMarkers();

    const points: MapMarkerPoint[] = [
      ...this.filteredOrganizations().map((organization) => ({
        kind: 'organization' as const,
        key: `organization:${organization.slug}`,
        coordinates: this.coordinatesForOrganization(organization),
        organization,
      })),
      ...this.filteredAdoptions().map((listing) => ({
        kind: 'adoption' as const,
        key: `adoption:${listing.slug}`,
        coordinates: this.coordinatesForListing(listing),
        listing,
      })),
    ];

    const groups = new globalThis.Map<string, MapMarkerPoint[]>();
    for (const point of points) {
      const groupKey = this.markerGroupKey(point.coordinates);
      groups.set(groupKey, [...(groups.get(groupKey) ?? []), point]);
    }

    for (const group of groups.values()) {
      group.forEach((point, index) => {
        const coordinates = this.displacedCoordinates(point.coordinates, index, group.length);
        if (point.kind === 'organization') {
          this.addOrganizationMarker(point.organization, coordinates);
        } else {
          this.addAdoptionMarker(point.listing, coordinates);
        }
      });
    }
  }

  private addOrganizationMarker(organization: AnimalOrganization, coordinates: [number, number]): void {
    const popup = this.mapPopup().setDOMContent(this.organizationPopup(organization));
    const marker = new Marker({ element: this.markerElement('organization', organization.type), anchor: 'bottom' })
      .setLngLat(coordinates)
      .setPopup(popup)
      .addTo(this.map!);
    popup.on('open', () => this.keepPopupInView(popup));
    this.markers.push(marker);
  }

  private addAdoptionMarker(listing: AdoptionListing, coordinates: [number, number]): void {
    const popup = this.mapPopup().setDOMContent(this.adoptionPopup(listing));
    const marker = new Marker({ element: this.markerElement('adoption'), anchor: 'bottom' })
      .setLngLat(coordinates)
      .setPopup(popup)
      .addTo(this.map!);
    popup.on('open', () => this.keepPopupInView(popup));
    this.markers.push(marker);
  }

  private clearMarkers(): void { while (this.markers.length) this.markers.pop()?.remove(); }

  private mapPopup(): Popup {
    return new Popup({
      anchor: 'bottom',
      closeButton: false,
      focusAfterOpen: false,
      maxWidth: '20rem',
      offset: [0, -49],
    });
  }

  private keepPopupInView(popup: Popup): void {
    requestAnimationFrame(() => {
      const popupElement = popup.getElement();
      if (!this.map || !popupElement) return;

      const padding = 12;
      const mapRect = this.mapContainer.nativeElement.getBoundingClientRect();
      const popupRect = popupElement.getBoundingClientRect();
      let horizontalOffset = 0;
      let verticalOffset = 0;

      if (popupRect.left < mapRect.left + padding) {
        horizontalOffset = popupRect.left - mapRect.left - padding;
      } else if (popupRect.right > mapRect.right - padding) {
        horizontalOffset = popupRect.right - mapRect.right + padding;
      }

      if (popupRect.top < mapRect.top + padding) {
        verticalOffset = popupRect.top - mapRect.top - padding;
      } else if (popupRect.bottom > mapRect.bottom - padding) {
        verticalOffset = popupRect.bottom - mapRect.bottom + padding;
      }

      if (horizontalOffset || verticalOffset) {
        this.map.panBy([horizontalOffset, verticalOffset], { duration: 250 });
      }
    });
  }

  private markerElement(kind: 'adoption' | 'organization', type?: OrganizationType): HTMLElement {
    const element = document.createElement('button');
    element.type = 'button';
    element.className = 'adoption-map-marker ' + kind + ' ' + (type ?? '');
    element.setAttribute('aria-label', kind === 'adoption' ? 'Ogłoszenie adopcyjne' : 'Organizacja');
    const icon = this.markerIcon(kind, type);
    element.innerHTML = '<span class="adoption-map-marker-bubble">' + icon + '</span>'; 
    return element;
  }

  private markerIcon(kind: 'adoption' | 'organization', type?: OrganizationType): string {
    if (kind === 'adoption') {
      return '<img class="adoption-map-marker-icon" src="/assets/icons/bunny.svg" alt="" />';
    }
    if (type === 'association') return '<span class="material-icons">volunteer_activism</span>';
    if (type === 'foster-home') return '<span class="material-icons">home</span>';
    return '<span class="material-icons">pets</span>';
  }

  private organizationPopup(organization: AnimalOrganization): HTMLElement {
    const wrapper = document.createElement('div');
    wrapper.className = 'adoption-map-popup';
    wrapper.innerHTML = [
      '<strong>' + organization.name + '</strong>',
      '<span>' + this.organizationTypeLabel(organization.type) + '</span>',
      '<span>' + this.addressLabel(organization) + '</span>',
      '<span>Przyjmuje króliki: ' + (organization.acceptsRabbits ? 'tak' : 'nie') + '</span>',
      organization.phone ? '<a href="tel:' + organization.phone + '">' + organization.phone + '</a>' : '',
      organization.email ? '<a href="mailto:' + organization.email + '">' + organization.email + '</a>' : '',
      organization.website ? '<a href="' + organization.website + '" target="_blank" rel="noopener noreferrer">strona / media społecznościowe</a>' : '',
    ].join('');

    if (this.auth.isAdmin()) {
      const actions = document.createElement('div');
      actions.className = 'adoption-map-popup-actions';

      const editButton = document.createElement('button');
      editButton.type = 'button';
      editButton.className = 'adoption-map-popup-edit';
      editButton.title = 'Edytuj organizacj\u0119';
      editButton.setAttribute('aria-label', 'Edytuj organizacj\u0119');
      editButton.innerHTML = '<span class="material-icons" aria-hidden="true">edit</span>';
      editButton.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        this.cmsEditor.openEdit(organizationCmsPath(organization.slug));
      });

      const deleteButton = document.createElement('button');
      deleteButton.type = 'button';
      deleteButton.className = 'adoption-map-popup-delete';
      deleteButton.title = 'Usuń organizację';
      deleteButton.setAttribute('aria-label', 'Usuń organizację');
      deleteButton.innerHTML = '<span class="material-icons" aria-hidden="true">delete</span>';
      deleteButton.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        this.cmsEditor.delete(organizationCmsPath(organization.slug));
      });

      actions.append(editButton, deleteButton);
      wrapper.append(actions);
    }

    return wrapper;
  }

  private adoptionPopup(listing: AdoptionListing): HTMLElement {
    const wrapper = document.createElement('div');
    wrapper.className = 'adoption-map-popup';
    wrapper.innerHTML = [
      '<strong>' + (listing.names.join(', ') || listing.title) + '</strong>',
      '<span>Króliki do adopcji</span>',
      '<span>' + (listing.location || listing.organization) + '</span>',
      '<a href="/adopcje/kroliczki/' + listing.slug + '">zobacz ogłoszenie</a>',
    ].join('');
    return wrapper;
  }

  private coordinatesForOrganization(organization: AnimalOrganization): [number, number] {
    const fallback = this.coordinatesFromPlace(organization.city, organization.region, organization.slug);
    if (typeof organization.longitude === 'number' && typeof organization.latitude === 'number') {
      const coordinates: [number, number] = [organization.longitude, organization.latitude];
      if (this.isWithinPolandBounds(coordinates)) return coordinates;
    }

    return fallback;
  }

  private coordinatesForListing(listing: AdoptionListing): [number, number] {
    return this.coordinatesFromPlace(listing.location, listing.regionSlug, listing.slug);
  }

  private coordinatesFromPlace(cityOrLocation: string | null | undefined, region: string | null | undefined, seed: string): [number, number] {
    const city = this.slug((cityOrLocation ?? '').split(',')[0] ?? '');
    const known = this.cityCoordinates[city] ?? this.cityCoordinates[city.split('-')[0]];
    const regionCenter = this.provinceCenter(region ?? cityOrLocation);
    const center = known ?? regionCenter ?? this.polandCenter;
    return this.clampToPolandBounds(center);
  }

  private provinceCenter(value: string | null | undefined): [number, number] | null {
    const key = this.slug(value ?? '');
    const province = this.provinces.find((entry) => entry.value === key || this.slug(entry.label) === key);
    return province?.center ?? null;
  }

  private isWithinPolandBounds([longitude, latitude]: [number, number]): boolean {
    const [[minLongitude, minLatitude], [maxLongitude, maxLatitude]] = this.polandBounds;
    return longitude >= minLongitude && longitude <= maxLongitude && latitude >= minLatitude && latitude <= maxLatitude;
  }

  private clampToPolandBounds([longitude, latitude]: [number, number]): [number, number] {
    const [[minLongitude, minLatitude], [maxLongitude, maxLatitude]] = this.polandBounds;
    return [
      Math.min(maxLongitude, Math.max(minLongitude, longitude)),
      Math.min(maxLatitude, Math.max(minLatitude, latitude)),
    ];
  }

  private fitPoland(duration = 0): void {
    this.map?.fitBounds(this.polandBounds, { padding: 18, duration, maxZoom: 4.75 });
  }

  private mapStyleDefinition(style: MapStyleKey): StyleSpecification {
    const styleDefinitions: Record<MapStyleKey, { source: string; tiles: string[]; attribution: string }> = {
      street: {
        source: 'openStreetMap',
        tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
        attribution: '? OpenStreetMap contributors',
      },
      terrain: {
        source: 'openTopoMap',
        tiles: ['https://tile.opentopomap.org/{z}/{x}/{y}.png'],
        attribution: '? OpenStreetMap contributors, SRTM | OpenTopoMap',
      },
      light: {
        source: 'cartoLight',
        tiles: ['https://a.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png', 'https://b.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png'],
        attribution: '? OpenStreetMap contributors ? CARTO',
      },
    };
    const selected = styleDefinitions[style];
    return {
      version: 8,
      sources: { [selected.source]: { type: 'raster', tiles: selected.tiles, tileSize: 256, attribution: selected.attribution } },
      layers: [{ id: selected.source, type: 'raster', source: selected.source }],
    };
  }

  private markerGroupKey([longitude, latitude]: [number, number]): string {
    return `${longitude.toFixed(3)}:${latitude.toFixed(3)}`;
  }

  private displacedCoordinates(center: [number, number], index: number, total: number): [number, number] {
    if (total <= 1) return center;

    const pointsPerRing = 8;
    const ring = Math.floor(index / pointsPerRing);
    const position = index % pointsPerRing;
    const angle = (Math.PI * 2 * position) / Math.min(total, pointsPerRing);
    const radius = 0.018 + ring * 0.012;
    const longitudeOffset = Math.cos(angle) * radius;
    const latitudeOffset = Math.sin(angle) * radius * 0.65;

    return this.clampToPolandBounds([center[0] + longitudeOffset, center[1] + latitudeOffset]);
  }

  private matchesOrganizationSearch(organization: AnimalOrganization): boolean {
    const query = this.slug(this.searchQuery());
    if (!query) return true;
    return [
      organization.name,
      organization.city,
      organization.region,
      organization.street,
      organization.email,
      organization.website,
      this.organizationTypeLabel(organization.type),
    ].some((value) => this.slug(value ?? '').includes(query));
  }

  private matchesAdoptionSearch(listing: AdoptionListing): boolean {
    const query = this.slug(this.searchQuery());
    if (!query) return true;
    return [
      listing.title,
      listing.location,
      listing.organization,
      listing.regionSlug,
      ...listing.names,
    ].some((value) => this.slug(value ?? '').includes(query));
  }

  private organizationTypeLabel(type: OrganizationType): string {
    if (type === 'foundation') return 'Fundacja';
    if (type === 'association') return 'Stowarzyszenie';
    return 'Dom tymczasowy';
  }

  private readableText(value: string | null | undefined): string {
    let text = String(value ?? '').trim();
    const replacements: Array<[string, string]> = [
      ['\u0139\u0081', '\u0141'],
      ['\u0139\u201a', '\u0142'],
      ['\u0139\u0161', '\u015a'],
      ['\u0139\u203a', '\u015b'],
      ['\u0139\u201e', '\u0144'],
      ['\u0102\u0142', '\u00f3'],
      ['\u00c4\u2026', '\u0105'],
      ['\u00c4\u2122', '\u0119'],
      ['\u00c4\u2021', '\u0107'],
      ['\u00c5\u0081', '\u0141'],
      ['\u00c5\u201a', '\u0142'],
      ['\u00c5\u0161', '\u015a'],
      ['\u00c5\u203a', '\u015b'],
      ['\u00c5\u201e', '\u0144'],
      ['\u00c3\u00b3', '\u00f3'],
      ['\u00c5\u00ba', '\u017a'],
      ['\u00c5\u00bc', '\u017c'],
    ];

    for (const [from, to] of replacements) {
      text = text.split(from).join(to);
    }

    return text;
  }

  private regionLabel(value: string | null | undefined): string {
    const text = this.readableText(value);
    const key = this.slug(text);
    const province = this.provinces.find((entry) => entry.value === text || entry.value === key || this.slug(entry.label) === key);

    return province ? this.provinceLabel(province.value) : text;
  }

  private addressLabel(organization: AnimalOrganization): string {
    const street = [organization.street, organization.buildingNo, organization.apartmentNo ? '/' + organization.apartmentNo : ''].filter(Boolean).join(' ');
    return [organization.postalCode, organization.city, street, organization.region].filter(Boolean).join(', ');
  }

  private slug(value: string): string {
    return this.readableText(value).toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  }
}
