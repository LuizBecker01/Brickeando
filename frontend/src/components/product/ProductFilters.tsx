import {
  Autocomplete,
  GoogleMap,
  LoadScript,
  CircleF,
  MarkerF,
} from "@react-google-maps/api";
import { useEffect, useRef, useState } from "react";
import type { ProductFilters as ProductFilterValues } from "../../services/api";

interface CategoryOption {
  id: string;
  name: string;
}

interface ProductFiltersProps {
  filters: ProductFilterValues;
  categories: CategoryOption[];
  onChange: (filters: ProductFilterValues) => void;
  onClear: () => void;
}

const mapCenter = { lat: -14.235, lng: -51.9253 };
const mapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as
  | string
  | undefined;

export function ProductFilters({
  filters,
  categories,
  onChange,
  onClear,
}: ProductFiltersProps) {
  const [isMapOpen, setIsMapOpen] = useState(false);
  const [mapsError, setMapsError] = useState(false);
  const [isMapsLoaded, setIsMapsLoaded] = useState(false);
  const autocompleteRef = useRef<google.maps.places.Autocomplete | null>(null);
  const hasAttemptedInitialLocationRef = useRef(false);
  const [draftLocation, setDraftLocation] = useState({
    locationName: filters.locationName ?? "",
    latitude: filters.latitude,
    longitude: filters.longitude,
    radiusKm: filters.radiusKm ?? 25,
  });
  const hasLocation =
    filters.latitude !== undefined && filters.longitude !== undefined;
  const openLocationModal = () => {
    hasAttemptedInitialLocationRef.current = Boolean(
      filters.locationName?.trim() ||
      (filters.latitude !== undefined && filters.longitude !== undefined),
    );
    setDraftLocation({
      locationName: filters.locationName ?? "",
      latitude: filters.latitude,
      longitude: filters.longitude,
      radiusKm: filters.radiusKm ?? 25,
    });
    setIsMapOpen(true);
  };

  useEffect(() => {
    if (!isMapOpen) {
      hasAttemptedInitialLocationRef.current = false;
      return;
    }

    if (
      hasAttemptedInitialLocationRef.current ||
      draftLocation.latitude !== undefined ||
      draftLocation.longitude !== undefined ||
      !navigator.geolocation
    ) {
      return;
    }

    hasAttemptedInitialLocationRef.current = true;
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setDraftLocation((current) => {
          if (
            current.locationName.trim() ||
            current.latitude !== undefined ||
            current.longitude !== undefined
          ) {
            return current;
          }

          return {
            ...current,
            locationName: "Minha localização",
            latitude: coords.latitude,
            longitude: coords.longitude,
          };
        });
      },
      () => undefined,
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 },
    );
  }, [isMapOpen, draftLocation.latitude, draftLocation.longitude]);

  useEffect(() => {
    const shouldResolveCity =
      draftLocation.locationName === "Minha localização" ||
      draftLocation.locationName === "Localização selecionada";

    if (
      !isMapsLoaded ||
      draftLocation.latitude === undefined ||
      draftLocation.longitude === undefined ||
      !shouldResolveCity
    ) {
      return;
    }

    const latitude = draftLocation.latitude;
    const longitude = draftLocation.longitude;
    const geocoder = new google.maps.Geocoder();
    geocoder.geocode(
      {
        location: { lat: latitude, lng: longitude },
      },
      (results, status) => {
        if (status === "OK" && results?.[0]) {
          const addressComponents = results.flatMap(
            (result) => result.address_components,
          );
          const city =
            addressComponents.find((component) =>
              component.types.includes("locality"),
            ) ??
            addressComponents.find((component) =>
              component.types.includes("administrative_area_level_2"),
            );

          setDraftLocation((current) => {
            if (
              current.latitude !== latitude ||
              current.longitude !== longitude
            ) {
              return current;
            }

            return {
              ...current,
              locationName: city?.long_name ?? results[0].formatted_address,
            };
          });
        }
      },
    );
  }, [
    isMapsLoaded,
    draftLocation.latitude,
    draftLocation.longitude,
    draftLocation.locationName,
  ]);

  const applyLocation = () => {
    onChange({ ...filters, ...draftLocation });
    setIsMapOpen(false);
  };

  const clearLocation = () => {
    onChange({
      ...filters,
      locationName: undefined,
      latitude: undefined,
      longitude: undefined,
      radiusKm: undefined,
    });
    setIsMapOpen(false);
  };

  const selectMapPoint = (latitude: number, longitude: number) => {
    setDraftLocation((current) => ({
      ...current,
      locationName: "Localização selecionada",
      latitude,
      longitude,
    }));
  };

  const locationField = (
    <label className="location-search-field">
      <span>Cidade ou município</span>
      <input
        value={draftLocation.locationName}
        onChange={(event) =>
          setDraftLocation((current) => ({
            ...current,
            locationName: event.target.value,
            latitude: undefined,
            longitude: undefined,
          }))
        }
        placeholder="Ex.: Novo Hamburgo, RS"
        autoComplete="off"
      />
    </label>
  );

  return (
    <section className="filters-panel" aria-label="Filtros de produtos">
      <div className="filters-fields">
        <label className="form-field filter-search">
          <span>Buscar anúncio</span>
          <input
            type="search"
            placeholder="Produto"
            value={filters.search ?? ""}
            onChange={(event) =>
              onChange({
                ...filters,
                search: event.target.value || undefined,
              })
            }
          />
        </label>

        <label className="form-field filter-category">
          <span>Categoria</span>
          <select
            value={filters.categoryId ?? ""}
            onChange={(event) =>
              onChange({
                ...filters,
                categoryId: event.target.value || undefined,
              })
            }
          >
            <option value="">Todas</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>

        <div className="location-filter filter-location">
          <button
            type="button"
            className={hasLocation ? "map-toggle is-selected" : "map-toggle"}
            aria-label={
              hasLocation
                ? `Alterar localização: ${filters.locationName ?? "selecionada"}`
                : "Escolher localização"
            }
            title={
              hasLocation
                ? `${filters.locationName ?? "Localização selecionada"} · ${filters.radiusKm ?? 25} km`
                : "Escolher localização"
            }
            aria-expanded={isMapOpen}
            aria-pressed={hasLocation}
            onClick={openLocationModal}
          >
            <span className="map-marker" aria-hidden="true" />
          </button>
        </div>

        <div className="filters-actions">
          <button
            type="button"
            className="clear-filter"
            aria-label="Limpar filtros"
            onClick={onClear}
          >
            <span className="clear-filter-full">Limpar filtros</span>
            <span className="clear-filter-compact" aria-hidden="true">
              Limpar
            </span>
          </button>
        </div>
      </div>

      {isMapOpen ? (
        <div
          className="location-modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setIsMapOpen(false);
          }}
        >
          <section
            className="location-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="location-modal-title"
          >
            <div className="location-modal-header">
              <div>
                <h2 id="location-modal-title">Mudar localização</h2>
                <p>Pesquise e selecione uma cidade ou município.</p>
              </div>
              <button
                type="button"
                className="modal-close"
                aria-label="Fechar"
                onClick={() => setIsMapOpen(false)}
              >
                ×
              </button>
            </div>

            <div className="location-modal-map-area">
              {mapsApiKey ? (
                <LoadScript
                  googleMapsApiKey={mapsApiKey}
                  libraries={["places"]}
                  loadingElement={
                    <div className="map-loading-surface" role="status">
                      Carregando mapa...
                    </div>
                  }
                  onLoad={() => {
                    setMapsError(false);
                    setIsMapsLoaded(true);
                  }}
                  onError={() => setMapsError(true)}
                >
                  <GoogleMap
                    mapContainerClassName="filter-map location-modal-map"
                    center={
                      draftLocation.latitude !== undefined &&
                      draftLocation.longitude !== undefined
                        ? {
                            lat: draftLocation.latitude,
                            lng: draftLocation.longitude,
                          }
                        : mapCenter
                    }
                    zoom={draftLocation.latitude !== undefined ? 10 : 3}
                    onClick={(event) => {
                      const position = event.latLng?.toJSON();
                      if (position) selectMapPoint(position.lat, position.lng);
                    }}
                  >
                    {draftLocation.latitude !== undefined &&
                    draftLocation.longitude !== undefined ? (
                      <>
                        <MarkerF
                          draggable
                          position={{
                            lat: draftLocation.latitude,
                            lng: draftLocation.longitude,
                          }}
                          onDragEnd={(event) => {
                            const position = event.latLng?.toJSON();
                            if (position)
                              selectMapPoint(position.lat, position.lng);
                          }}
                        />
                        <CircleF
                          center={{
                            lat: draftLocation.latitude,
                            lng: draftLocation.longitude,
                          }}
                          radius={draftLocation.radiusKm * 1000}
                          options={{
                            fillColor: "#176b68",
                            fillOpacity: 0.15,
                            strokeColor: "#176b68",
                            strokeOpacity: 0.7,
                            strokeWeight: 2,
                          }}
                        />
                      </>
                    ) : null}
                  </GoogleMap>
                </LoadScript>
              ) : (
                <p className="map-help">
                  Configure `VITE_GOOGLE_MAPS_API_KEY` para ativar o mapa.
                </p>
              )}
              {mapsError ? (
                <p className="map-help">
                  Não foi possível carregar o mapa. Verifique a chave do Google
                  Maps.
                </p>
              ) : null}
            </div>

            <div className="location-modal-controls">
              {isMapsLoaded ? (
                <Autocomplete
                  options={{
                    types: ["(cities)"],
                    componentRestrictions: { country: "br" },
                  }}
                  onLoad={(autocomplete) => {
                    autocompleteRef.current = autocomplete;
                  }}
                  onPlaceChanged={() => {
                    const autocomplete = autocompleteRef.current;
                    const place = autocomplete?.getPlace();
                    const position = place?.geometry?.location?.toJSON();
                    if (place && position) {
                      setDraftLocation((current) => ({
                        ...current,
                        locationName:
                          place.name ??
                          place.formatted_address ??
                          "Cidade selecionada",
                        latitude: position.lat,
                        longitude: position.lng,
                      }));
                    }
                  }}
                >
                  {locationField}
                </Autocomplete>
              ) : (
                locationField
              )}

              <label className="location-radius-field">
                <span>Raio</span>
                <select
                  value={draftLocation.radiusKm}
                  onChange={(event) =>
                    setDraftLocation((current) => ({
                      ...current,
                      radiusKm: Number(event.target.value),
                    }))
                  }
                >
                  {[5, 10, 25, 41, 50, 100].map((radius) => (
                    <option key={radius} value={radius}>
                      {radius} quilômetros
                    </option>
                  ))}
                </select>
              </label>

              {hasLocation ? (
                <button
                  type="button"
                  className="clear-location location-clear-action"
                  onClick={clearLocation}
                >
                  Remover localização
                </button>
              ) : null}
            </div>

            <div className="location-modal-actions">
              <button
                type="button"
                className="inventory-action secondary"
                onClick={() => setIsMapOpen(false)}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="primary-button"
                onClick={applyLocation}
              >
                Aplicar localização
              </button>
            </div>
          </section>
        </div>
      ) : null}
    </section>
  );
}
