const fs = require('fs');
const path = require('path');

const OLD_URL = 'https://ems-transport.onrender.com';
const NEW_URL = 'https://caldimproducts.com/transport';

function walkDir(dir, callback) {
  fs.readdirSync(dir).forEach(f => {
    const dirPath = path.join(dir, f);
    const isDirectory = fs.statSync(dirPath).isDirectory();
    if (f === 'node_modules' || f === '.git' || f === 'dist' || f === 'build') {
      return;
    }
    isDirectory ? walkDir(dirPath, callback) : callback(dirPath);
  });
}

function processFile(filePath) {
  if (!filePath.match(/\.(js|jsx|ts|tsx)$/)) return;
  const content = fs.readFileSync(filePath, 'utf8');
  if (content.includes(OLD_URL)) {
    console.log(`Updating ${filePath}`);
    const newContent = content.replace(new RegExp(OLD_URL, 'g'), NEW_URL);
    fs.writeFileSync(filePath, newContent, 'utf8');
  }
}

console.log('Processing frontend...');
walkDir(path.join(__dirname, 'frontend'), processFile);
console.log('Processing Transport_Mobile...');
walkDir(path.join(__dirname, 'Transport_Mobile'), processFile);
console.log('Done.');
