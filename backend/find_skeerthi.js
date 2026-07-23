const mongoose = require('mongoose');
require('dotenv').config();

async function searchUser() {
  const targetEmail = 'skeerthi2504@gmail.com';
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB.");

    const admin = mongoose.connection.db.admin();
    const dbsInfo = await admin.listDatabases();
    
    for (const dbInfo of dbsInfo.databases) {
      const dbName = dbInfo.name;
      if (['admin', 'local', 'config'].includes(dbName)) continue;
      
      const db = mongoose.connection.useDb(dbName);
      const collections = await db.db.listCollections().toArray();
      
      for (const col of collections) {
        const docs = await db.db.collection(col.name).find({}).toArray();
        for (const doc of docs) {
          const str = JSON.stringify(doc).toLowerCase();
          if (str.includes(targetEmail.toLowerCase())) {
            console.log(`FOUND in Db: ${dbName}, Collection: ${col.name}`);
            console.log(doc);
          }
        }
      }
    }
    console.log("Search complete.");
  } catch (err) {
    console.error(err);
  } finally {
    await mongoose.disconnect();
  }
}

searchUser();
