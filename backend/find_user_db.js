const mongoose = require('mongoose');
require('dotenv').config();

async function search() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB.");

    const admin = mongoose.connection.db.admin();
    const dbsInfo = await admin.listDatabases();
    

    //host
    for (const dbInfo of dbsInfo.databases) {
      const dbName = dbInfo.name;
      // Skip system databases
      if (['admin', 'local', 'config'].includes(dbName)) continue;
      
      const db = mongoose.connection.useDb(dbName);
      const collections = await db.db.listCollections().toArray();
      
      for (const col of collections) {
        const docs = await db.db.collection(col.name).find({}).toArray();
        for (const doc of docs) {
          // Check if any value contains 'skeerthi2504'
          const str = JSON.stringify(doc).toLowerCase();
          if (str.includes('skeerthi2504') || str.includes('caldim')) {
            console.log(`Found in DB: '${dbName}', Collection: '${col.name}'`);
            console.log(doc);
          }
        }
      }
    }
  } catch (err) {
    console.error(err);
  } finally {
    await mongoose.disconnect();
  }
}

search();
