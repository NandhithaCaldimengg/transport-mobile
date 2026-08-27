const bcrypt = require('bcryptjs');
const Vendor = require('../models/Vendor');
const Driver = require('../models/Driver');

const getVendors = async (req, res) => {
  try {
    const filter = { tenant: 'ems_transport' };
    if (req.emsTenantId) {
      filter.$or = [
        { emsTenantId: req.emsTenantId },
        { emsTenantId: { $exists: false } },
        { emsTenantId: '' }
      ];
    }
    const limit = parseInt(req.query.limit) || 100;
    const skip = parseInt(req.query.skip) || 0;
    const vendors = await Vendor.find(filter).skip(skip).limit(limit);
    res.json(vendors);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch vendors' });
  }
};

const createVendor = async (req, res) => {
  try {
    const body = { ...req.body, tenant: 'ems_transport', emsTenantId: req.emsTenantId };

    // Check for existing fields
    if (body.email) {
      const existing = await Vendor.findOne({ tenant: 'ems_transport', email: new RegExp(`^${body.email}$`, 'i') });
      if (existing) return res.status(400).json({ error: 'Email already exists' });
      const existingDriver = await Driver.findOne({ tenant: 'ems_transport', email: new RegExp(`^${body.email}$`, 'i') });
      if (existingDriver) return res.status(400).json({ error: 'Email already exists in drivers' });
    }
    if (body.username) {
      const existing = await Vendor.findOne({ tenant: 'ems_transport', username: new RegExp(`^${body.username}$`, 'i') });
      if (existing) return res.status(400).json({ error: 'Username already exists' });
      const existingDriver = await Driver.findOne({ tenant: 'ems_transport', username: new RegExp(`^${body.username}$`, 'i') });
      if (existingDriver) return res.status(400).json({ error: 'Username already exists in drivers' });
    }
    if (body.phone) {
      const existing = await Vendor.findOne({ tenant: 'ems_transport', phone: body.phone });
      if (existing) return res.status(400).json({ error: 'Phone already exists' });
      const existingDriver = await Driver.findOne({ tenant: 'ems_transport', phone: body.phone });
      if (existingDriver) return res.status(400).json({ error: 'Phone already exists in drivers' });
    }

    if (body.password) {
      body.password = await bcrypt.hash(body.password, 10);
    }
    const vendor = new Vendor(body);
    const saved = await vendor.save();
    res.status(201).json(saved);
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to create vendor' });
  }
};

const updateVendor = async (req, res) => {
  try {
    const updateData = { ...req.body };
    const vendorId = req.params.id;

    // Check for existing fields in other vendors
    if (updateData.email) {
      const existing = await Vendor.findOne({ tenant: 'ems_transport', email: new RegExp(`^${updateData.email}$`, 'i'), _id: { $ne: vendorId } });
      if (existing) return res.status(400).json({ error: 'Email already exists' });
      const existingDriver = await Driver.findOne({ tenant: 'ems_transport', email: new RegExp(`^${updateData.email}$`, 'i') });
      if (existingDriver) return res.status(400).json({ error: 'Email already exists in drivers' });
    }
    if (updateData.username) {
      const existing = await Vendor.findOne({ tenant: 'ems_transport', username: new RegExp(`^${updateData.username}$`, 'i'), _id: { $ne: vendorId } });
      if (existing) return res.status(400).json({ error: 'Username already exists' });
      const existingDriver = await Driver.findOne({ tenant: 'ems_transport', username: new RegExp(`^${updateData.username}$`, 'i') });
      if (existingDriver) return res.status(400).json({ error: 'Username already exists in drivers' });
    }
    if (updateData.phone) {
      const existing = await Vendor.findOne({ tenant: 'ems_transport', phone: updateData.phone, _id: { $ne: vendorId } });
      if (existing) return res.status(400).json({ error: 'Phone already exists' });
      const existingDriver = await Driver.findOne({ tenant: 'ems_transport', phone: updateData.phone });
      if (existingDriver) return res.status(400).json({ error: 'Phone already exists in drivers' });
    }

    if (updateData.password) {
      updateData.password = await bcrypt.hash(updateData.password, 10);
    } else {
      delete updateData.password;
    }
    const filter = { _id: vendorId, tenant: 'ems_transport' };
    if (req.emsTenantId) {
      filter.$or = [
        { emsTenantId: req.emsTenantId },
        { emsTenantId: { $exists: false } },
        { emsTenantId: '' }
      ];
    }
    const vendor = await Vendor.findOneAndUpdate(
      filter,
      updateData,
      { new: true }
    );
    if (!vendor) return res.status(404).json({ error: 'Vendor not found' });
    res.json(vendor);
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to update vendor' });
  }
};

const deleteVendor = async (req, res) => {
  try {
    const filter = { _id: req.params.id, tenant: 'ems_transport' };
    if (req.emsTenantId) {
      filter.$or = [
        { emsTenantId: req.emsTenantId },
        { emsTenantId: { $exists: false } },
        { emsTenantId: '' }
      ];
    }
    const deleted = await Vendor.findOneAndDelete(filter);
    if (!deleted) return res.status(404).json({ error: 'Vendor not found' });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete vendor' });
  }
};

module.exports = {
  getVendors,
  createVendor,
  updateVendor,
  deleteVendor
};
