/**
 * GpsService
 * A provider-agnostic service for retrieving coordinates from various GPS Providers.
 * Supports: FleetX, LocoNav, Wialon, Geotab, Custom API.
 */




class GpsService {
  /**
   * Fetches latest vehicle location from the specified GPS provider
   * @param {Object} vehicle - Vehicle mongoose document or object
   * @returns {Promise<{latitude: number, longitude: number, provider: string, source: string}>}
   */
  static async getVehicleLocation(vehicle) {
    const { gpsProvider, gpsApiKey, gpsBaseUrl, gpsDeviceId, plateNumber } = vehicle || {};
    
    // If not configured, fall back to simulated mock location
    if (!gpsProvider || !gpsDeviceId) {
      return this.getMockLocation(plateNumber || 'MockVehicle');
    }

    let url = '';
    let headers = {
      'Accept': 'application/json',
    };

    const providerKey = gpsProvider.toLowerCase().trim();

    // Map each provider-specific endpoint & headers
    switch (providerKey) {
      case 'fleetx':
        url = `${gpsBaseUrl || 'https://api.fleetx.io'}/v1/devices/${gpsDeviceId}/location`;
        headers['Authorization'] = `Bearer ${gpsApiKey}`;
        break;

      case 'loconav':
        url = `${gpsBaseUrl || 'https://api.loconav.com'}/v2/devices/${gpsDeviceId}/position`;
        headers['Authorization'] = gpsApiKey;
        break;

      case 'wialon':
        // Wialon uses JSON-RPC or REST authentication
        url = `${gpsBaseUrl || 'https://hst-api.wialon.com'}/wialon/ajax.html?svc=core/search_item&params={"id":${gpsDeviceId},"flags":1024}&sid=${gpsApiKey}`;
        break;

      case 'geotab':
        url = `${gpsBaseUrl || 'https://my.geotab.com'}/apiv1/GetDeviceStatus`;
        headers['x-api-key'] = gpsApiKey;
        break;

      case 'custom api':
      case 'custom':
      default:
        if (!gpsBaseUrl) {
          throw new Error('gpsBaseUrl is required for custom GPS provider configuration.');
        }
        url = `${gpsBaseUrl}/devices/${gpsDeviceId}/gps`;
        headers['x-api-key'] = gpsApiKey;
        break;
    }

    try {
      const response = await fetch(url, { 
        headers, 
        signal: AbortSignal.timeout(3000) // Timeout after 3 seconds
      });

      if (!response.ok) {
        throw new Error(`Provider API responded with HTTP status ${response.status}`);
      }

      const data = await response.json();
      let latitude = null;
      let longitude = null;

      // Normalize fields across different provider outputs
      if (providerKey === 'fleetx') {
        latitude = parseFloat(data.latitude || data.lat || data.location?.lat);
        longitude = parseFloat(data.longitude || data.lng || data.location?.lng);
      } else if (providerKey === 'loconav') {
        latitude = parseFloat(data.lat || data.latitude);
        longitude = parseFloat(data.lng || data.longitude);
      } else if (providerKey === 'wialon') {
        // Wialon search_item response format
        latitude = parseFloat(data.item?.pos?.y);
        longitude = parseFloat(data.item?.pos?.x);
      } else if (providerKey === 'geotab') {
        latitude = parseFloat(data.result?.latitude || data.latitude);
        longitude = parseFloat(data.result?.longitude || data.longitude);
      } else {
        // Custom / Default REST response
        latitude = parseFloat(data.lat || data.latitude || data.coords?.latitude);
        longitude = parseFloat(data.lng || data.longitude || data.lon || data.coords?.longitude);
      }

      if (isNaN(latitude) || isNaN(longitude) || latitude === null || longitude === null) {
        throw new Error('Valid coordinates not found in API response');
      }

      return {
        latitude,
        longitude,
        provider: gpsProvider,
        source: 'live_api',
        timestamp: new Date().toISOString()
      };

    } catch (err) {
      console.warn(`[GpsService] Failed live fetch for ${plateNumber} via ${gpsProvider}:`, err.message);
      // Fail gracefully: Return mock location with fallback flag
      return {
        ...this.getMockLocation(plateNumber || 'MockVehicle'),
        fallbackReason: err.message
      };
    }
  }

  /**
   * Generates a simulated live location based on plate number (moves dynamically)
   */
  static getMockLocation(identifier) {
    // Generate base coordinates around office/airport (e.g. Bangalore center)
    const baseLat = 12.9716;
    const baseLng = 77.5946;

    // Use hash of plate/id to keep it somewhat stable but moving
    let hash = 0;
    for (let i = 0; i < identifier.length; i++) {
      hash = identifier.charCodeAt(i) + ((hash << 5) - hash);
    }

    const timeSeed = Date.now() / 60000; // changes every minute
    const offsetLat = Math.sin(timeSeed + hash) * 0.015;
    const offsetLng = Math.cos(timeSeed + hash) * 0.015;

    return {
      latitude: baseLat + offsetLat,
      longitude: baseLng + offsetLng,
      provider: 'MockGPS',
      source: 'simulator',
      timestamp: new Date().toISOString()
    };
  }
}

module.exports = GpsService;
