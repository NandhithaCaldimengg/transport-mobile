const fs = require('fs');
const content = fs.readFileSync('c:/Users/user/Desktop/Caldim Projects/calRide/EMS_Transport/backend/index.js', 'utf8');
const lines = content.split('\n');
lines.forEach((line, index) => {
  if (line.includes('SupportTicket') || line.includes('support-tickets') || line.includes('tickets')) {
    console.log(`Line ${index + 1}: ${line.trim()}`);
  }
});
