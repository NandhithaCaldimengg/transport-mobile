const mongoose = require('mongoose');
require('dotenv').config();

const Driver = require('./models/Driver');
const Vendor = require('./models/Vendor');

async function check() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB.");

    const vendors = await Vendor.find({});
    console.log("--- Vendors ---");
    vendors.forEach(v => {
      console.log(`Name: ${v.name}, Username: '${v.username}', Password: '${v.password}', Tenant: '${v.tenant}'`);
    });

    const drivers = await Driver.find({});
    console.log("--- Drivers ---");
    drivers.forEach(d => {
      console.log(`Name: ${d.name}, Username: '${d.username}', Password: '${d.password}', Tenant: '${d.tenant}'`);
    });

  } catch (err) {
    console.error(err);
  } finally {
    await mongoose.disconnect();
  }
}

check();
