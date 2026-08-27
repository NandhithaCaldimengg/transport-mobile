const Vehicle = require('../models/Vehicle');
const Vendor = require('../models/Vendor');
const AppConfig = require('../models/AppConfig');

const getVehicles = async (req, res) => {
  try {
    const filter = { tenant: 'ems_transport', emsTenantId: req.emsTenantId };
    if (req.query.vendorId) {
      filter.vendorId = req.query.vendorId;
    }
    const limit = parseInt(req.query.limit) || 100;
    const skip = parseInt(req.query.skip) || 0;
    const vehicles = await Vehicle.find(filter).populate('vendorId').skip(skip).limit(limit);
    res.json(vehicles);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch vehicles' });
  }
};

const createVehicle = async (req, res) => {
  try {
    const { plateNumber } = req.body;
    if (plateNumber !== undefined) {
      const upper = String(plateNumber).toUpperCase().trim();
      const cleaned = upper.replace(/[\s\-]/g, '');
      const regex = /^[A-Z]{2}[0-9]{1,2}[A-Z]{1,3}[0-9]{1,4}$/;
      if (!regex.test(cleaned)) {
        return res.status(400).json({ error: 'Invalid vehicle plate number format. Format must match e.g. KA01AB1234.' });
      }
      req.body.plateNumber = cleaned;
    }
    const vehicle = new Vehicle({ ...req.body, tenant: 'ems_transport', emsTenantId: req.emsTenantId });
    const saved = await vehicle.save();
    res.status(201).json(saved);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create vehicle' });
  }
};

const updateVehicle = async (req, res) => {
  try {
    const { plateNumber } = req.body;
    if (plateNumber !== undefined) {
      const upper = String(plateNumber).toUpperCase().trim();
      const cleaned = upper.replace(/[\s\-]/g, '');
      const regex = /^[A-Z]{2}[0-9]{1,2}[A-Z]{1,3}[0-9]{1,4}$/;
      if (!regex.test(cleaned)) {
        return res.status(400).json({ error: 'Invalid vehicle plate number format. Format must match e.g. KA01AB1234.' });
      }
      req.body.plateNumber = cleaned;
    }
    const vehicle = await Vehicle.findOneAndUpdate(
      { _id: req.params.id, tenant: 'ems_transport', emsTenantId: req.emsTenantId },
      req.body,
      { new: true }
    );
    if (!vehicle) return res.status(404).json({ error: 'Vehicle not found' });
    res.json(vehicle);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update vehicle' });
  }
};

const deleteVehicle = async (req, res) => {
  try {
    const deleted = await Vehicle.findOneAndDelete({ _id: req.params.id, tenant: 'ems_transport', emsTenantId: req.emsTenantId });
    if (!deleted) return res.status(404).json({ error: 'Vehicle not found' });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete vehicle' });
  }
};

const getVehicleCategories = async (req, res) => {
  try {
    if (req.query.vendorId) {
      const filter = { _id: req.query.vendorId, tenant: 'ems_transport' };
      if (req.emsTenantId) {
        filter.$or = [
          { emsTenantId: req.emsTenantId },
          { emsTenantId: { $exists: false } },
          { emsTenantId: '' }
        ];
      }
      const vendor = await Vendor.findOne(filter);
      if (vendor && vendor.serviceType) {
        const vendorCats = vendor.serviceType
          .split(',')
          .map(s => s.trim())
          .filter(Boolean);
        return res.json(vendorCats.map(c => ({ name: c })));
      }
    }
    
    let config = await AppConfig.findOne({ tenant: 'ems_transport', emsTenantId: req.emsTenantId });
    if (config && config.fares && config.fares.length > 0) {
      const cats = config.fares.map(f => f.vehicleType);
      return res.json(cats.map(c => ({ name: c })));
    }
    
    res.json([]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch vehicle categories' });
  }
};

module.exports = {
  getVehicles,
  createVehicle,
  updateVehicle,
  deleteVehicle,
  getVehicleCategories
};
