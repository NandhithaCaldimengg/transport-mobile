const mongoose = require('mongoose');
const Vendor = require('../models/Vendor');
const Driver = require('../models/Driver');

const getProfile = async (req, res) => {
  try {
    const userName = req.params.name.toLowerCase().trim();

    // Check Vendor first
    const vendorMatch = await Vendor.findOne({
      $or: [
        { email: new RegExp(`^${userName}$`, 'i') },
        { username: new RegExp(`^${userName}$`, 'i') }
      ]
    });
    if (vendorMatch) {
      return res.json({
        name: vendorMatch.name,
        email: vendorMatch.email,
        phone: vendorMatch.phone || '',
        location: vendorMatch.address || ''
      });
    }

    // Check Driver next
    const driverMatch = await Driver.findOne({
      $or: [
        { email: new RegExp(`^${userName}$`, 'i') },
        { username: new RegExp(`^${userName}$`, 'i') }
      ]
    });
    if (driverMatch) {
      return res.json({
        name: driverMatch.name,
        email: driverMatch.email,
        phone: driverMatch.phone || '',
        location: ''
      });
    }

    const emsNewDb = mongoose.connection.useDb('ems_new');
    const activeTenant = req.emsTenantId || '';
    
    let orgs = [];
    if (activeTenant) {
      const org = await emsNewDb.db.collection('organizations').findOne({ tenantId: new RegExp(`^${activeTenant.trim()}$`, 'i') });
      if (org) {
        orgs.push(org);
      }
    }
    
    if (orgs.length === 0) {
      orgs = await emsNewDb.db.collection('organizations').find({}).toArray();
    }
    
    for (const org of orgs) {
      if (org.ownerEmail && (org.ownerEmail.toLowerCase() === userName || (org.ownerFirstName && org.ownerFirstName.toLowerCase() === userName))) {
        let photo = '';
        if (org.tenantId) {
          const tenantDbName = `ems_tenant_${org.tenantId.toLowerCase().trim()}`;
          const tenantDb = mongoose.connection.useDb(tenantDbName);
          const CandidateCol = tenantDb.models['Candidate'] || tenantDb.model('Candidate', new mongoose.Schema({}, { strict: false }));
          const candidateMatch = await CandidateCol.findOne({
            $or: [
              { emailId: new RegExp(`^${org.ownerEmail}$`, 'i') },
              { officialEmail: new RegExp(`^${org.ownerEmail}$`, 'i') }
            ]
          });
          if (candidateMatch && candidateMatch.photo) {
            photo = candidateMatch.photo;
            if (!photo.startsWith('http') && !photo.startsWith('data:') && !photo.startsWith('/')) {
              photo = `data:image/jpeg;base64,${photo}`;
            }
          }
        }
        return res.json({
          name: `${org.ownerFirstName || ''} ${org.ownerLastName || ''}`.trim(),
          email: org.ownerEmail,
          phone: org.ownerPhone || '',
          location: org.ownerAddress || org.address || org.contactAddress || '',
          photo: photo
        });
      }

      if (!org.tenantId) continue;
      const tenantDbName = `ems_tenant_${org.tenantId.toLowerCase().trim()}`;
      const tenantDb = mongoose.connection.useDb(tenantDbName);

      const UserCol = tenantDb.models['User'] || tenantDb.model('User', new mongoose.Schema({}, { strict: false }));
      const users = await UserCol.find({});
      const userMatch = users.find(u => {
        const fullName = (u.name || '').toLowerCase();
        const email = (u.email || '').toLowerCase();
        return fullName === userName || email === userName || fullName.includes(userName) || email.includes(userName);
      });

      if (userMatch) {
        let photo = userMatch.photo || '';
        if (!photo) {
          const CandidateCol = tenantDb.models['Candidate'] || tenantDb.model('Candidate', new mongoose.Schema({}, { strict: false }));
          const candidateMatch = await CandidateCol.findOne({
            $or: [
              { emailId: new RegExp(`^${userMatch.email}$`, 'i') },
              { officialEmail: new RegExp(`^${userMatch.email}$`, 'i') }
            ]
          });
          if (candidateMatch && candidateMatch.photo) {
            photo = candidateMatch.photo;
          }
        }
        return res.json({
          name: userMatch.name,
          email: userMatch.email,
          phone: userMatch.phone || '',
          location: userMatch.location || userMatch.address || '',
          photo: (photo && !photo.startsWith('http') && !photo.startsWith('data:') && !photo.startsWith('/')) ? `data:image/jpeg;base64,${photo}` : photo
        });
      }

      const Candidate = tenantDb.models['Candidate'] || tenantDb.model('Candidate', new mongoose.Schema({}, { strict: false }));
      const candidates = await Candidate.find({});
      const match = candidates.find(c => {
        const fullName = `${c.firstName || ''} ${c.lastName || ''}`.trim().toLowerCase();
        const email = (c.emailId || c.officialEmail || '').toLowerCase();
        return fullName === userName || email === userName || fullName.includes(userName) || (c.firstName && c.firstName.toLowerCase().includes(userName));
      });
      
      if (match) {
        const addr = match.presentAddress || {};
        const parts = [addr.addressLine1, addr.addressLine2, addr.city, addr.state, addr.country].filter(Boolean);
        
        return res.json({
          name: `${match.firstName || ''} ${match.lastName || ''}`.trim(),
          email: match.emailId || match.officialEmail || '',
          phone: match.phone || match.workPhone || '',
          location: parts.length > 0 ? parts.join(', ') : '',
          photo: (match.photo && !match.photo.startsWith('http') && !match.photo.startsWith('data:') && !match.photo.startsWith('/')) ? `data:image/jpeg;base64,${match.photo}` : (match.photo || '')
        });
      }
    }
    
    res.status(404).json({ error: 'User not found in EMS' });
  } catch (error) {
    console.error('Profile fetch error:', error);
    res.status(500).json({ error: 'Server error fetching profile' });
  }
};

const updateProfile = async (req, res) => {
  try {
    const userName = req.params.name.toLowerCase().trim();
    const { email, phone, location } = req.body;

    const emsNewDb = mongoose.connection.useDb('ems_new');
    let allOrgs = await emsNewDb.collection('organizations').find({}).toArray();

    const checkGlobalConflict = async (checkEmail, checkPhone, excludeId) => {
      const v = await Vendor.findOne({ $or: [{ email: new RegExp(`^${checkEmail}$`, 'i') }, { phone: checkPhone }] });
      if (v && v._id.toString() !== excludeId.toString()) return v.phone === checkPhone ? 'This phone number is already in use by a vendor.' : 'This email is already in use by a vendor.';

      const d = await Driver.findOne({ $or: [{ email: new RegExp(`^${checkEmail}$`, 'i') }, { phone: checkPhone }] });
      if (d && d._id.toString() !== excludeId.toString()) return d.phone === checkPhone ? 'This phone number is already in use by a driver.' : 'This email is already in use by a driver.';

      const o = await emsNewDb.collection('organizations').findOne({ $or: [{ ownerEmail: new RegExp(`^${checkEmail}$`, 'i') }, { ownerPhone: checkPhone }] });
      if (o && o._id.toString() !== excludeId.toString()) return o.ownerPhone === checkPhone ? 'This phone number is already in use by an organization owner.' : 'This email is already in use by an organization owner.';

      for (const org of allOrgs) {
        if (!org.tenantId) continue;
        const tenantDbName = `ems_tenant_${org.tenantId.toLowerCase().trim()}`;
        const tenantDb = mongoose.connection.useDb(tenantDbName);

        const UserCol = tenantDb.models['User'] || tenantDb.model('User', new mongoose.Schema({}, { strict: false }));
        const u = await UserCol.findOne({ $or: [{ email: new RegExp(`^${checkEmail}$`, 'i') }, { phone: checkPhone }] });
        if (u && u._id.toString() !== excludeId.toString()) return u.phone === checkPhone ? 'This phone number is already in use by a user.' : 'This email is already in use by a user.';

        const CandidateCol = tenantDb.models['Candidate'] || tenantDb.model('Candidate', new mongoose.Schema({}, { strict: false }));
        const c = await CandidateCol.findOne({ $or: [{ emailId: new RegExp(`^${checkEmail}$`, 'i') }, { officialEmail: new RegExp(`^${checkEmail}$`, 'i') }, { phone: checkPhone }] });
        if (c && c._id.toString() !== excludeId.toString()) return c.phone === checkPhone ? 'This phone number is already in use by a candidate.' : 'This email is already in use by a candidate.';
      }
      return null;
    };

    // Check and update Vendor
    const vendorMatch = await Vendor.findOne({
      $or: [
        { email: new RegExp(`^${userName}$`, 'i') },
        { username: new RegExp(`^${userName}$`, 'i') }
      ]
    });
    if (vendorMatch) {
      const errorMsg = await checkGlobalConflict(email, phone, vendorMatch._id);
      if (errorMsg) return res.status(400).json({ error: errorMsg });

      vendorMatch.email = email;
      vendorMatch.phone = phone;
      if (location !== undefined) vendorMatch.address = location;
      await vendorMatch.save();
      return res.json({ success: true, message: 'Vendor profile details updated successfully!' });
    }

    // Check and update Driver
    const driverMatch = await Driver.findOne({
      $or: [
        { email: new RegExp(`^${userName}$`, 'i') },
        { username: new RegExp(`^${userName}$`, 'i') }
      ]
    });
    if (driverMatch) {
      const errorMsg = await checkGlobalConflict(email, phone, driverMatch._id);
      if (errorMsg) return res.status(400).json({ error: errorMsg });

      driverMatch.email = email;
      driverMatch.phone = phone;
      await driverMatch.save();
      return res.json({ success: true, message: 'Driver profile details updated successfully!' });
    }


    const activeTenant = req.emsTenantId || '';
    
    let orgs = [];
    if (activeTenant) {
      const org = await emsNewDb.db.collection('organizations').findOne({ tenantId: new RegExp(`^${activeTenant.trim()}$`, 'i') });
      if (org) orgs.push(org);
    }
    if (orgs.length === 0) {
      orgs = await emsNewDb.db.collection('organizations').find({}).toArray();
    }
    
    for (const org of orgs) {
      if (org.ownerEmail && (org.ownerEmail.toLowerCase() === userName || (org.ownerFirstName && org.ownerFirstName.toLowerCase() === userName))) {
        const errorMsg = await checkGlobalConflict(email, phone, org._id);
        if (errorMsg) return res.status(400).json({ error: errorMsg });

        await emsNewDb.collection('organizations').updateOne(
          { _id: org._id },
          { $set: { ownerEmail: email, ownerPhone: phone, ownerAddress: location, address: location, contactAddress: location } }
        );
        return res.json({ success: true, message: 'Owner profile updated' });
      }

      if (!org.tenantId) continue;
      const tenantDbName = `ems_tenant_${org.tenantId.toLowerCase().trim()}`;
      const tenantDb = mongoose.connection.useDb(tenantDbName);

      const UserCol = tenantDb.models['User'] || tenantDb.model('User', new mongoose.Schema({}, { strict: false }));
      const users = await UserCol.find({});
      const userMatch = users.find(u => {
        const fullName = (u.name || '').toLowerCase();
        const uEmail = (u.email || '').toLowerCase();
        return fullName === userName || uEmail === userName || fullName.includes(userName) || uEmail.includes(userName);
      });

      if (userMatch) {
        const errorMsg = await checkGlobalConflict(email, phone, userMatch._id);
        if (errorMsg) return res.status(400).json({ error: errorMsg });

        await UserCol.updateOne(
          { _id: userMatch._id },
          { $set: { email, phone, location, address: location } }
        );
        return res.json({ success: true, message: 'User profile updated' });
      }

      const Candidate = tenantDb.models['Candidate'] || tenantDb.model('Candidate', new mongoose.Schema({}, { strict: false }));
      const candidates = await Candidate.find({});
      const match = candidates.find(c => {
        const fullName = `${c.firstName || ''} ${c.lastName || ''}`.trim().toLowerCase();
        const cEmail = (c.emailId || c.officialEmail || '').toLowerCase();
        return fullName === userName || cEmail === userName || fullName.includes(userName) || (c.firstName && c.firstName.toLowerCase().includes(userName));
      });
      
      if (match) {
        const errorMsg = await checkGlobalConflict(email, phone, match._id);
        if (errorMsg) return res.status(400).json({ error: errorMsg });

        const addressParts = location ? location.split(',') : [];
        const presentAddress = {
          addressLine1: addressParts[0]?.trim() || '',
          addressLine2: addressParts[1]?.trim() || '',
          city: addressParts[2]?.trim() || '',
          state: addressParts[3]?.trim() || '',
          country: addressParts[4]?.trim() || ''
        };
        await Candidate.updateOne(
          { _id: match._id },
          { 
            $set: { 
              emailId: email, 
              officialEmail: email,
              phone: phone, 
              presentAddress 
            } 
          }
        );
        return res.json({ success: true, message: 'Candidate profile updated' });
      }
    }
    
    res.status(404).json({ error: 'User not found in EMS' });
  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({ error: 'Server error updating profile' });
  }
};

module.exports = {
  getProfile,
  updateProfile
};
