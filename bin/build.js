const updateFolder = require('./update-folder');
const path = require('path');
//dist
const sourceFolder = path.join(__dirname, `../src`);
const targetFolder = path.join(__dirname, `../build`);
updateFolder(sourceFolder, targetFolder);
