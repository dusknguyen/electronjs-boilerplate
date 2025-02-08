const fs = require('fs');
const path = require('path');
const JavaScriptObfuscator = require('javascript-obfuscator');
const UglifyJS = require('uglify-js');
function randomInRange(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
function randomElementFromArray(arr) {
  // Generate a random index within the bounds of the array length
  const randomIndex = Math.floor(Math.random() * arr.length);
  // Return the element at the randomly selected index
  return arr[randomIndex];
}

// Function to minify JS file
const IdentifierNamesGenerator = ['hexadecimal', 'mangled', 'mangled-shuffled'];
const StringArrayEncoding = ['base64', 'rc4'];

function obfuscateRandomJSFile(filePath) {
  const inputJS = fs.readFileSync(filePath, 'utf8');

  const obfuscated = JavaScriptObfuscator.obfuscate(inputJS, {
    compact: true,
    disableConsoleOutput: true,
    log: true,
    numbersToExpressions: true,
    simplify: true,
    stringArray: true,
    stringArrayCallsTransform: false,
    stringArrayCallsTransformThreshold: 0,
    stringArrayEncoding: [randomElementFromArray(StringArrayEncoding).toString()],
    stringArrayIndexShift: false,
    stringArrayRotate: false,
    stringArrayShuffle: false,
    stringArrayWrappersCount: 1,
    stringArrayWrappersChainedCalls: false,
    stringArrayWrappersParametersMaxCount: 2,
    stringArrayWrappersType: 'variable',
    stringArrayThreshold: 1,
    target: 'browser-no-eval',
  }).getObfuscatedCode();
  const minifiedJS = UglifyJS.minify(obfuscated, {
    mangle: true,
    ie8: true,
    webkit: true,
  }).code;

  fs.writeFileSync(filePath, minifiedJS);
  return;
}
// Function to loop through directory and minify files
function obfuscateJSFilesInDirRandom(dirPath) {
  fs.readdirSync(dirPath).forEach((file) => {
    const filePath = path.join(dirPath, file);
    if (fs.statSync(filePath).isDirectory()) {
      obfuscateJSFilesInDirRandom(filePath); // Recursive call for subdirectories
    } else {
      const ext = path.extname(filePath);
      switch (ext) {
        case '.js':
          obfuscateRandomJSFile(filePath);
          break;
        default:
          // Do nothing for other file types
          break;
      }
    }
  });
}

const publicDistPath = path.join(__dirname, '../dist/');
obfuscateJSFilesInDirRandom(publicDistPath);
const publicBuildPath = path.join(__dirname, '../build/');
obfuscateJSFilesInDirRandom(publicBuildPath);
module.exports = obfuscateJSFilesInDirRandom;
