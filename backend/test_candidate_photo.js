const mongoose = require('mongoose');

const mongoUri = 'mongodb+srv://manishiva_db_user:Caldim12345678@cluster0.xdpmrau.mongodb.net/ems_transport?appName=Cluster0';

async function test() {
  await mongoose.connect(mongoUri);
  console.log('Connected!');
  
  const emsNewDb = mongoose.connection.useDb('ems_new');
  const orgs = await emsNewDb.collection('organizations').find({}).toArray();
  
  for (const org of orgs) {
    const tenantId = org.tenantId;
    if (!tenantId) continue;
    const dbName = `ems_tenant_${tenantId.toLowerCase().trim()}`;
    const tenantDb = mongoose.connection.useDb(dbName);
    
    const candidate = await tenantDb.collection('candidates').findOne({ $or: [{ photo: { $exists: true } }, { profilePhoto: { $exists: true } }, { profilePicture: { $exists: true } }] });
    if (candidate) {
      console.log('FOUND photo field in tenant:', dbName);
      console.log('Candidate photo fields:', {
        photo: !!candidate.photo,
        profilePhoto: !!candidate.profilePhoto,
        profilePicture: !!candidate.profilePicture,
        avatar: !!candidate.avatar
      });
      break;
    }
  }
  
  await mongoose.disconnect();
}

test().catch(console.error);
