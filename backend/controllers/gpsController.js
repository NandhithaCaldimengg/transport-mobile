const getDirections = async (req, res) => {
  try {
    const { origin, destination } = req.query;
    if (!origin || !destination) {
      return res.status(400).json({ error: 'origin and destination are required' });
    }
    const mapsKey = process.env.GOOGLE_MAPS_API_KEY;
    if (!mapsKey) {
      return res.json({ distance: { text: 'N/A', value: 0 }, duration: { text: 'N/A', value: 0 } });
    }
    const url = `https://maps.googleapis.com/maps/api/directions/json?origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(destination)}&key=${mapsKey}`;
    const response = await fetch(url);
    const data = await response.json();
    if (data.status === 'OK' && data.routes && data.routes[0]) {
      const leg = data.routes[0].legs[0];
      return res.json({
        distance: leg.distance,
        duration: leg.duration
      });
    }
    return res.json({ distance: { text: 'N/A', value: 0 }, duration: { text: 'N/A', value: 0 } });
  } catch (error) {
    console.error('Directions error:', error);
    res.json({ distance: { text: 'N/A', value: 0 }, duration: { text: 'N/A', value: 0 } });
  }
};

const getAutocomplete = async (req, res) => {
  try {
    const { query } = req.query;
    if (!query) return res.json([]);
    
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=jsonv2&limit=5`;
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'EMS-Transport-Portal/1.0 (contact@calems.com)'
      }
    });
    
    if (!response.ok) {
      throw new Error(`Nominatim API returned status: ${response.status}`);
    }
    
    const data = await response.json();
    const results = (data || []).map(p => ({
      place_id: p.place_id,
      display_name: p.display_name,
      lat: p.lat,
      lon: p.lon
    }));
    
    res.json(results);
  } catch (error) {
    console.error('Autocomplete error:', error);
    res.json([]);
  }
};

module.exports = {
  getDirections,
  getAutocomplete
};
