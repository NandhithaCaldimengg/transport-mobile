const bcrypt = require('bcryptjs');
const Driver = require('../models/Driver');
const Vendor = require('../models/Vendor');

const getDrivers = async (req, res) => {
  try {
    const filter = { tenant: 'ems_transport' };
    if (req.emsTenantId) {
      filter.$or = [
        { emsTenantId: req.emsTenantId },
        { emsTenantId: { $exists: false } },
        { emsTenantId: '' }
      ];
    }
    if (req.query.vendorId) {
      filter.vendorId = req.query.vendorId;
    }
    const limit = parseInt(req.query.limit) || 100;
    const skip = parseInt(req.query.skip) || 0;
    const drivers = await Driver.find(filter).populate('vehicleId').populate('vendorId').skip(skip).limit(limit);
    res.json(drivers);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch drivers' });
  }
};

const createDriver = async (req, res) => {
  try {
    const plain = { ...req.body };

    // Check for existing fields
    if (plain.email) {
      const existing = await Driver.findOne({ tenant: 'ems_transport', email: new RegExp(`^${plain.email}$`, 'i') });
      if (existing) return res.status(400).json({ error: 'Email already exists' });
      const existingVendor = await Vendor.findOne({ tenant: 'ems_transport', email: new RegExp(`^${plain.email}$`, 'i') });
      if (existingVendor) return res.status(400).json({ error: 'Email already exists in vendors' });
    }
    if (plain.username) {
      const existing = await Driver.findOne({ tenant: 'ems_transport', username: new RegExp(`^${plain.username}$`, 'i') });
      if (existing) return res.status(400).json({ error: 'Username already exists' });
      const existingVendor = await Vendor.findOne({ tenant: 'ems_transport', username: new RegExp(`^${plain.username}$`, 'i') });
      if (existingVendor) return res.status(400).json({ error: 'Username already exists in vendors' });
    }
    if (plain.phone) {
      const existing = await Driver.findOne({ tenant: 'ems_transport', phone: plain.phone });
      if (existing) return res.status(400).json({ error: 'Phone already exists' });
      const existingVendor = await Vendor.findOne({ tenant: 'ems_transport', phone: plain.phone });
      if (existingVendor) return res.status(400).json({ error: 'Phone already exists in vendors' });
    }
    if (plain.licenseNumber) {
      const existing = await Driver.findOne({ tenant: 'ems_transport', licenseNumber: plain.licenseNumber });
      if (existing) return res.status(400).json({ error: 'License Number already exists' });
    }

    if (plain.password) {
      plain.password = await bcrypt.hash(plain.password, 10);
    }
    const driver = new Driver({ ...plain, tenant: 'ems_transport', emsTenantId: req.emsTenantId });
    const saved = await driver.save();
    res.status(201).json(saved);
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to create driver' });
  }
};

const updateDriver = async (req, res) => {
  try {
    const updateData = { ...req.body };
    const driverId = req.params.id;

    // Check for existing fields in other drivers
    if (updateData.email) {
      const existing = await Driver.findOne({ tenant: 'ems_transport', email: new RegExp(`^${updateData.email}$`, 'i'), _id: { $ne: driverId } });
      if (existing) return res.status(400).json({ error: 'Email already exists' });
      const existingVendor = await Vendor.findOne({ tenant: 'ems_transport', email: new RegExp(`^${updateData.email}$`, 'i') });
      if (existingVendor) return res.status(400).json({ error: 'Email already exists in vendors' });
    }
    if (updateData.username) {
      const existing = await Driver.findOne({ tenant: 'ems_transport', username: new RegExp(`^${updateData.username}$`, 'i'), _id: { $ne: driverId } });
      if (existing) return res.status(400).json({ error: 'Username already exists' });
      const existingVendor = await Vendor.findOne({ tenant: 'ems_transport', username: new RegExp(`^${updateData.username}$`, 'i') });
      if (existingVendor) return res.status(400).json({ error: 'Username already exists in vendors' });
    }
    if (updateData.phone) {
      const existing = await Driver.findOne({ tenant: 'ems_transport', phone: updateData.phone, _id: { $ne: driverId } });
      if (existing) return res.status(400).json({ error: 'Phone already exists' });
      const existingVendor = await Vendor.findOne({ tenant: 'ems_transport', phone: updateData.phone });
      if (existingVendor) return res.status(400).json({ error: 'Phone already exists in vendors' });
    }
    if (updateData.licenseNumber) {
      const existing = await Driver.findOne({ tenant: 'ems_transport', licenseNumber: updateData.licenseNumber, _id: { $ne: driverId } });
      if (existing) return res.status(400).json({ error: 'License Number already exists' });
    }

    if (updateData.password) {
      updateData.password = await bcrypt.hash(updateData.password, 10);
    } else {
      delete updateData.password;
    }
    const filter = { _id: driverId, tenant: 'ems_transport' };
    if (req.emsTenantId) {
      filter.$or = [
        { emsTenantId: req.emsTenantId },
        { emsTenantId: { $exists: false } },
        { emsTenantId: '' }
      ];
    }
    const driver = await Driver.findOneAndUpdate(
      filter,
      updateData,
      { new: true }
    ).populate('vehicleId').populate('vendorId');
    if (!driver) return res.status(404).json({ error: 'Driver not found' });
    res.json(driver);
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to update driver' });
  }
};

const deleteDriver = async (req, res) => {
  try {
    const filter = { _id: req.params.id, tenant: 'ems_transport' };
    if (req.emsTenantId) {
      filter.$or = [
        { emsTenantId: req.emsTenantId },
        { emsTenantId: { $exists: false } },
        { emsTenantId: '' }
      ];
    }
    const deleted = await Driver.findOneAndDelete(filter);
    if (!deleted) return res.status(404).json({ error: 'Driver not found' });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete driver' });
  }
};

module.exports = {
  getDrivers,
  createDriver,
  updateDriver,
  deleteDriver
};
