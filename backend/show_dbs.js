const mongoose = require('mongoose');
require('dotenv').config();

async function showDbs() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    const admin = mongoose.connection.db.admin();
    const dbsInfo = await admin.listDatabases();
    console.log("Databases:");
    dbsInfo.databases.forEach(db => console.log(` - ${db.name}`));
  } catch (err) {
    console.error(err);
  } finally {
    await mongoose.disconnect();
  }
}
showDbs();
