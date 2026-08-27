const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { resolveAllUsersByUsernameOrEmail } = require('../services/authService');

const login = async (req, res) => {
  try {
    const { username, password, tenant } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }
    if (!tenant || !tenant.trim()) {
      return res.status(400).json({ error: 'Organization name is required' });
    }

    const allResolved = await resolveAllUsersByUsernameOrEmail(username, tenant);
    if (allResolved.length === 0) {
      return res.status(401).json({ error: 'Invalid organization, username or password' });
    }

    let matchedResolved = null;
    for (const resolved of allResolved) {
      let isPasswordCorrect = false;
      let pwdToCompare = '';

      if (resolved.type === 'vendor' || resolved.type === 'driver') {
        pwdToCompare = resolved.record.password || '';
        isPasswordCorrect = pwdToCompare.startsWith('$2')
          ? bcrypt.compareSync(password, pwdToCompare)
          : (pwdToCompare === password);
      } else if (resolved.type === 'owner') {
        pwdToCompare = resolved.record.ownerPassword || '';
        isPasswordCorrect = pwdToCompare.startsWith('$2')
          ? bcrypt.compareSync(password, pwdToCompare)
          : (pwdToCompare === password);
      } else if (resolved.type === 'candidate') {
        pwdToCompare = resolved.record.password || '';
        isPasswordCorrect = pwdToCompare.startsWith('$2')
          ? bcrypt.compareSync(password, pwdToCompare)
          : (pwdToCompare === password);
      }

      if (isPasswordCorrect) {
        matchedResolved = resolved;
        if (!pwdToCompare.startsWith('$2')) {
          try {
            const hashed = bcrypt.hashSync(password, 10);
            if (resolved.type === 'vendor' || resolved.type === 'driver') {
              await resolved.record.constructor.updateOne({ _id: resolved.id }, { password: hashed });
            } else if (resolved.type === 'owner') {
              const emsDb = mongoose.connection.useDb('ems_new');
              await emsDb.db.collection('organizations').updateOne({ _id: resolved.id }, { $set: { ownerPassword: hashed } });
            } else if (resolved.type === 'candidate') {
              await resolved.record.constructor.updateOne({ _id: resolved.id }, { password: hashed });
            }
          } catch (upgradeErr) {
            console.error('Password auto-upgrade failed:', upgradeErr);
          }
        }
        break;
      }
    }

    if (!matchedResolved) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    const resolved = matchedResolved;
    
    let photo = resolved.record.photo || '';
    if (resolved.type === 'owner' && resolved.tenantId && resolved.record.ownerEmail) {
      const tenantDbName = `ems_tenant_${resolved.tenantId.toLowerCase().trim()}`;
      const tenantDb = mongoose.connection.useDb(tenantDbName);
      const CandidateCol = tenantDb.models['Candidate'] || tenantDb.model('Candidate', new mongoose.Schema({}, { strict: false }));
      const candidateMatch = await CandidateCol.findOne({
        $or: [
          { emailId: new RegExp(`^${resolved.record.ownerEmail}$`, 'i') },
          { officialEmail: new RegExp(`^${resolved.record.ownerEmail}$`, 'i') }
        ]
      });
      if (candidateMatch && candidateMatch.photo) {
        photo = candidateMatch.photo;
      }
    }
    if (photo && !photo.startsWith('http') && !photo.startsWith('data:') && !photo.startsWith('/')) {
      photo = `data:image/jpeg;base64,${photo}`;
    }

    let returnUser = {
      id: resolved.id,
      name: resolved.type === 'vendor' || resolved.type === 'driver'
        ? resolved.record.name
        : resolved.type === 'owner'
          ? `${resolved.record.ownerFirstName || ''} ${resolved.record.ownerLastName || ''}`.trim()
          : `${resolved.record.firstName || ''} ${resolved.record.lastName || ''}`.trim(),
      email: resolved.type === 'vendor' || resolved.type === 'driver'
        ? resolved.record.email
        : resolved.type === 'owner'
          ? resolved.record.ownerEmail
          : (resolved.record.emailId || resolved.record.emailID || resolved.record.officialEmail || resolved.record.email),
      role: resolved.role,
      tenantId: resolved.tenantId,
      photo: photo
    };

    if (resolved.type === 'driver' && resolved.record.vendorId) {
      returnUser.vendorId = resolved.record.vendorId;
    } else if (resolved.type === 'vendor') {
      returnUser.vendorId = resolved.record._id;
    }

    const token = jwt.sign(
      {
        id: returnUser.id,
        role: returnUser.role,
        tenantId: returnUser.tenantId
      },
      process.env.JWT_SECRET || 'zoho_clone_secret_key_2026',
      { expiresIn: '24h' }
    );

    return res.json({
      success: true,
      user: returnUser,
      token
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Server error during login' });
  }
};

const userRole = async (req, res) => {
  try {
    const username = req.params.username.trim().toLowerCase();
    const tenant = req.query.tenant || null;
    const allResolved = await resolveAllUsersByUsernameOrEmail(username, tenant);

    let bestResolved = { role: 'passenger', id: username, tenantId: tenant || '' };
    let nameVal = username;
    let vendorIdVal = undefined;

    if (allResolved.length > 0) {
      const match = allResolved.find(r => r.role.toLowerCase() !== 'passenger') || allResolved[0];
      bestResolved = match;
      nameVal = match.type === 'vendor' || match.type === 'driver'
        ? match.record.name
        : match.type === 'owner'
          ? `${match.record.ownerFirstName || ''} ${match.record.ownerLastName || ''}`.trim()
          : `${match.record.firstName || ''} ${match.record.lastName || ''}`.trim();
      vendorIdVal = match.vendorId || (match.type === 'driver' ? match.record.vendorId : undefined);
    }

    const token = jwt.sign(
      {
        id: bestResolved.id || username,
        role: bestResolved.role || 'passenger',
        tenantId: bestResolved.tenantId || ''
      },
      process.env.JWT_SECRET || 'zoho_clone_secret_key_2026',
      { expiresIn: '24h' }
    );

    return res.json({
      role: bestResolved.role || 'passenger',
      id: bestResolved.id || username,
      name: nameVal,
      vendorId: vendorIdVal,
      token
    });
  } catch (error) {
    console.error('Error in user-role endpoint:', error);
    res.status(500).json({ error: 'Failed to resolve user role' });
  }
};

module.exports = { login, userRole };
