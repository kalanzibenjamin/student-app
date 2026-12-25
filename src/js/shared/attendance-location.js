export const DEMO_CAMPUS_ATTENDANCE_LOCATION = Object.freeze({
  latitude: 0.3476,
  longitude: 32.6293,
  radiusMeters: 150,
});

function distanceBetweenMeters(latitudeA, longitudeA, latitudeB, longitudeB) {
  const earthRadiusMeters = 6_371_000;
  const toRadians = (degrees) => (degrees * Math.PI) / 180;
  const latitudeDifference = toRadians(latitudeB - latitudeA);
  const longitudeDifference = toRadians(longitudeB - longitudeA);
  const haversine =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(toRadians(latitudeA)) *
      Math.cos(toRadians(latitudeB)) *
      Math.sin(longitudeDifference / 2) ** 2;

  return earthRadiusMeters * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

export function checkCurrentLocation(target) {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject({ code: 'unavailable' });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const distanceMeters = distanceBetweenMeters(
          position.coords.latitude,
          position.coords.longitude,
          target.latitude,
          target.longitude,
        );
        const accuracy = Number.isFinite(position.coords.accuracy)
          ? position.coords.accuracy
          : 0;

        if (distanceMeters > target.radiusMeters) {
          reject({ code: 'outside-radius', distanceMeters });
          return;
        }

        if (distanceMeters + accuracy > target.radiusMeters) {
          reject({ code: 'inaccurate' });
          return;
        }

        resolve();
      },
      reject,
      { enableHighAccuracy: true, maximumAge: 0, timeout: 15_000 },
    );
  });
}

export function getLocationErrorMessage(error, locationName = 'venue') {
  if (error.code === 'unavailable') {
    return 'Location services are unavailable in this browser.';
  }
  if (error.code === 'outside-radius') {
    return `You appear to be about ${Math.round(error.distanceMeters)} m from the ${locationName}. Move closer and try again.`;
  }
  if (error.code === 'inaccurate') {
    return 'Your location is too imprecise near the edge of the check-in area. Try again with a clearer GPS signal.';
  }

  const messages = {
    1: 'Location access was denied. Allow it in your browser settings, then try again.',
    2: 'Your location could not be determined. Check that location services are enabled and try again.',
    3: 'The location request timed out. Try again when location services are available.',
  };
  return messages[error.code] || 'Unable to check your location. Please try again.';
}
