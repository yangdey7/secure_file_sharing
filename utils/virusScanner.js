const clamav = require('clamav.js');
const fs = require('fs');
const path = require('path');

// Scans file and returns promise
const scanFile = (filePath) => {
    return new Promise((resolve, reject) => {
        const port = 3310; // default ClamAV port
        const host = '127.0.0.1';
        clamav.createScanner(port, host).scanFile(filePath, (err, object, malicious) => {
            if (err) return reject(err);
            if (malicious) return reject(new Error('File is infected!'));
            resolve(true);
        });
    });
};

module.exports = scanFile;
