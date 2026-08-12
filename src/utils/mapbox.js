import mbxGeocoding from '@mapbox/mapbox-sdk/services/geocoding';

const mapboxToken = import.meta.env.VITE_MAPBOX_TOKEN;
const geocodingClient = mbxGeocoding({ accessToken: mapboxToken });

export function getCoordinates(query) {
  return geocodingClient
    .forwardGeocode({
      query,
      limit: 1,
    })
    .send()
    .then(response => {
      const match = response.body.features[0];
      return {
        placeName: match.place_name,
        lat: match.geometry.coordinates[1],
        lon: match.geometry.coordinates[0],
      };
    });
}
