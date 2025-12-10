const jwt = require('jsonwebtoken');
const generateToken = require('../../utils/generateToken');

// Mock jsonwebtoken
jest.mock('jsonwebtoken');

describe('generateToken Utility', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.JWT_SECRET = 'test-secret-key';
  });

  it('should generate a JWT token with correct payload', () => {
    const mockToken = 'mock-jwt-token';
    jwt.sign.mockReturnValue(mockToken);

    const userId = 'user123';
    const result = generateToken(userId);

    expect(jwt.sign).toHaveBeenCalledWith(
      { id: userId },
      'test-secret-key',
      { expiresIn: '1d' }
    );
    expect(result).toBe(mockToken);
  });

  it('should use JWT_SECRET from environment', () => {
    process.env.JWT_SECRET = 'custom-secret';
    const mockToken = 'mock-jwt-token';
    jwt.sign.mockReturnValue(mockToken);

    generateToken('user123');

    expect(jwt.sign).toHaveBeenCalledWith(
      expect.any(Object),
      'custom-secret',
      expect.any(Object)
    );
  });

  it('should set expiration to 1 day', () => {
    const mockToken = 'mock-jwt-token';
    jwt.sign.mockReturnValue(mockToken);

    generateToken('user123');

    expect(jwt.sign).toHaveBeenCalledWith(
      expect.any(Object),
      expect.any(String),
      { expiresIn: '1d' }
    );
  });

  it('should handle different user IDs', () => {
    const mockToken = 'mock-jwt-token';
    jwt.sign.mockReturnValue(mockToken);

    generateToken('user456');
    generateToken('admin789');

    expect(jwt.sign).toHaveBeenCalledTimes(2);
    expect(jwt.sign).toHaveBeenNthCalledWith(
      1,
      { id: 'user456' },
      expect.any(String),
      expect.any(Object)
    );
    expect(jwt.sign).toHaveBeenNthCalledWith(
      2,
      { id: 'admin789' },
      expect.any(String),
      expect.any(Object)
    );
  });
});

