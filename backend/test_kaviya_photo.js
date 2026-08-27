const mongoose = require('mongoose');

const mongoUri = 'mongodb+srv://manishiva_db_user:Caldim12345678@cluster0.xdpmrau.mongodb.net/ems_transport?appName=Cluster0';

async function test() {
  await mongoose.connect(mongoUri);
  console.log('Connected!');
  
  const email = 'kaviyakannan@gmail.com';
  
  const transportDb = mongoose.connection.useDb('ems_transport');
  const Vendor = transportDb.models['Vendor'] || transportDb.model('Vendor', new mongoose.Schema({}, { strict: false }));
  const Driver = transportDb.models['Driver'] || transportDb.model('Driver', new mongoose.Schema({}, { strict: false }));
  
  let v = await Vendor.findOne({ email });
  if (v) console.log('Found in Vendor. Photo:', v.photo ? v.photo.substring(0, 50) + '...' : 'none');
  
  let d = await Driver.findOne({ email });
  if (d) console.log('Found in Driver. Photo:', d.photo ? d.photo.substring(0, 50) + '...' : 'none');

  const emsNewDb = mongoose.connection.useDb('ems_new');
  const orgs = await emsNewDb.collection('organizations').find({}).toArray();
  for (const org of orgs) {
    if (org.ownerEmail === email) {
      console.log('Found as owner of org:', org.name);
    }
    
    if (!org.tenantId) continue;
    const tenantDbName = `ems_tenant_${org.tenantId.toLowerCase().trim()}`;
    const tenantDb = mongoose.connection.useDb(tenantDbName);
    
    const UserCol = tenantDb.models['User'] || tenantDb.model('User', new mongoose.Schema({}, { strict: false }));
    const Candidate = tenantDb.models['Candidate'] || tenantDb.model('Candidate', new mongoose.Schema({}, { strict: false }));
    
    const u = await UserCol.findOne({ email });
    if (u) {
        console.log(`Found in User (${tenantDbName}). Photo:`, u.photo ? u.photo.substring(0, 50) + '...' : 'none');
        console.log('User photo type:', typeof u.photo);
    }
    
    const c = await Candidate.findOne({ $or: [{ emailId: email }, { officialEmail: email }] });
    if (c) {
        console.log(`Found in Candidate (${tenantDbName}). Photo:`, c.photo ? c.photo.substring(0, 50) + '...' : 'none');
        console.log('Candidate photo type:', typeof c.photo);
    }
  }

  await mongoose.disconnect();
}

test().catch(console.error);
