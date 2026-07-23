const fs = require('fs');
const content = fs.readFileSync('c:/Users/user/Desktop/Caldim Projects/calRide/EMS_Transport/frontend/src/pages/Login.jsx', 'utf8');
const lines = content.split('\n');
lines.forEach((line, index) => {
  if (line.includes('calRideUser')) {
    console.log(`Line ${index + 1}: ${line.trim()}`);
  }
});
