const fs = require('fs');
const path = require('path');
const clamd = require('clamdjs');

const scanner = clamd.createScanner('127.0.0.1', 3310);

// Scan file function
const scanFile = (filePath) => {
    return new Promise((resolve, reject) => {
        scanner.scanFile(filePath, (err, reply) => {
            if (err) return reject(err);

            if (clamd.isInfected(reply)) {
                return reject(new Error('File is infected!'));
            }

            resolve(true);
        });
    });
};

module.exports = scanFile;
