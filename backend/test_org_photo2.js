const mongoose = require('mongoose');

const mongoUri = 'mongodb+srv://manishiva_db_user:Caldim12345678@cluster0.xdpmrau.mongodb.net/ems_transport?appName=Cluster0';

async function test() {
  await mongoose.connect(mongoUri);
  console.log('Connected!');
  
  const emsNewDb = mongoose.connection.useDb('ems_new');
  const org = await emsNewDb.collection('organizations').findOne({ 
    $or: [
      { ownerFirstName: new RegExp('Vignesh', 'i') },
      { ownerEmail: new RegExp('vignesh', 'i') }
    ]
  });
  
  if (org) {
    console.log('generalSettings:', JSON.stringify(org.generalSettings, null, 2));
    
    const tenantDbName = `ems_tenant_${org.tenantId.toLowerCase().trim()}`;
    const tenantDb = mongoose.connection.useDb(tenantDbName);
    const users = await tenantDb.collection('users').find({ email: org.ownerEmail }).toArray();
    console.log('Found users with same email in tenant db:', users.length);
    if (users.length > 0) {
      console.log('User photo:', users[0].photo ? true : false);
      if (users[0].photo) {
        console.log('User photo is a string?', typeof users[0].photo === 'string');
      }
    }
    
    const candidates = await tenantDb.collection('candidates').find({ 
      $or: [
        { emailId: org.ownerEmail },
        { officialEmail: org.ownerEmail }
      ]
    }).toArray();
    console.log('Found candidates with same email in tenant db:', candidates.length);
    if (candidates.length > 0) {
      console.log('Candidate photo:', candidates[0].photo ? true : false);
    }
  } else {
    console.log('Org not found.');
  }
  
  await mongoose.disconnect();
}

test().catch(console.error);
