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
    console.log('FOUND ORG:', org.organizationName);
    console.log('Keys:', Object.keys(org));
    console.log('Photo fields:', {
      photo: !!org.photo,
      ownerPhoto: !!org.ownerPhoto,
      logo: !!org.logo,
      profilePhoto: !!org.profilePhoto,
      profileImage: !!org.profileImage,
      image: !!org.image,
      avatar: !!org.avatar
    });
  } else {
    console.log('Org not found.');
  }
  
  await mongoose.disconnect();
}

test().catch(console.error);
