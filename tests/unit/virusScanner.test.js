// Mock clamdjs before requiring the module
jest.mock('clamdjs');

describe('Virus Scanner Utility', () => {
  let mockScanner;
  let scanFile;
  let clamd;

  beforeEach(() => {
    jest.clearAllMocks();
    jest.resetModules();
    
    // Get the mocked clamd module
    clamd = require('clamdjs');
    
    // Create mock scanner
    mockScanner = {
      scanFile: jest.fn()
    };
    
    // Mock clamd functions
    clamd.createScanner = jest.fn().mockReturnValue(mockScanner);
    clamd.isInfected = jest.fn();
    
    // Now require the module after mocks are set up
    scanFile = require('../../utils/virusScanner');
  });

  it('should scan file and return true for clean file', (done) => {
    const filePath = '/path/to/file.pdf';
    const cleanReply = 'OK';

    mockScanner.scanFile.mockImplementation((path, callback) => {
      callback(null, cleanReply);
    });
    clamd.isInfected.mockReturnValue(false);

    scanFile(filePath)
      .then((result) => {
        expect(result).toBe(true);
        expect(mockScanner.scanFile).toHaveBeenCalledWith(filePath, expect.any(Function));
        done();
      })
      .catch(done);
  });

  it('should reject for infected file', (done) => {
    const filePath = '/path/to/infected.pdf';
    const infectedReply = 'FOUND';

    mockScanner.scanFile.mockImplementation((path, callback) => {
      callback(null, infectedReply);
    });
    clamd.isInfected.mockReturnValue(true);

    scanFile(filePath)
      .then(() => {
        done(new Error('Should have rejected infected file'));
      })
      .catch((error) => {
        expect(error.message).toBe('File is infected!');
        expect(mockScanner.scanFile).toHaveBeenCalledWith(filePath, expect.any(Function));
        done();
      });
  });

  it('should reject on scan error', (done) => {
    const filePath = '/path/to/file.pdf';
    const scanError = new Error('Scan failed');

    mockScanner.scanFile.mockImplementation((path, callback) => {
      callback(scanError, null);
    });

    scanFile(filePath)
      .then(() => {
        done(new Error('Should have rejected on error'));
      })
      .catch((error) => {
        expect(error).toBe(scanError);
        done();
      });
  });

  it('should use correct scanner configuration', () => {
    // The scanner is created when the module is loaded in beforeEach
    // We verify it was called with correct parameters
    expect(clamd.createScanner).toHaveBeenCalledWith('127.0.0.1', 3310);
    expect(clamd.createScanner).toHaveBeenCalledTimes(1);
  });
});
