const https = require('https');

https.get('https://ems-transport.onrender.com/api/configurations', (resp) => {
  let data = '';
  resp.on('data', (chunk) => {
    data += chunk;
  });
  resp.on('end', () => {
    console.log("Response:", data);
  });
}).on("error", (err) => {
  console.log("Error: " + err.message);
});
