const userController = require('../../controllers/userController');
const User = require('../../models/User');

// Mock dependencies
jest.mock('../../models/User');

describe('User Controller', () => {
  let req, res;

  beforeEach(() => {
    req = {
      body: {},
      params: {},
      user: {
        id: 'user123',
        role: 'user'
      }
    };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis()
    };
    jest.clearAllMocks();
  });

  describe('getProfile', () => {
    it('should get user profile successfully', async () => {
      const mockUser = {
        _id: 'user123',
        username: 'testuser',
        email: 'test@example.com',
        role: 'user'
      };

      User.findById.mockReturnValue({
        select: jest.fn().mockResolvedValue(mockUser)
      });

      await userController.getProfile(req, res);

      expect(User.findById).toHaveBeenCalledWith('user123');
      expect(res.json).toHaveBeenCalledWith({ user: mockUser });
    });

    it('should return 404 if user not found', async () => {
      User.findById.mockReturnValue({
        select: jest.fn().mockResolvedValue(null)
      });

      await userController.getProfile(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({ message: 'User not found' });
    });

    it('should handle server errors', async () => {
      User.findById.mockReturnValue({
        select: jest.fn().mockRejectedValue(new Error('Database error'))
      });

      await userController.getProfile(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Server error',
        error: 'Database error'
      });
    });
  });

  describe('updateProfile', () => {
    it('should update user profile successfully', async () => {
      req.body = {
        username: 'newusername',
        email: 'newemail@example.com'
      };

      const mockUpdatedUser = {
        _id: 'user123',
        username: 'newusername',
        email: 'newemail@example.com',
        role: 'user'
      };

      User.findByIdAndUpdate.mockReturnValue({
        select: jest.fn().mockResolvedValue(mockUpdatedUser)
      });

      await userController.updateProfile(req, res);

      expect(User.findByIdAndUpdate).toHaveBeenCalledWith(
        'user123',
        { username: 'newusername', email: 'newemail@example.com' },
        { new: true }
      );
      expect(res.json).toHaveBeenCalledWith({
        message: 'Profile updated successfully',
        user: mockUpdatedUser
      });
    });

    it('should handle server errors', async () => {
      req.body = {
        username: 'newusername',
        email: 'newemail@example.com'
      };

      User.findByIdAndUpdate.mockReturnValue({
        select: jest.fn().mockRejectedValue(new Error('Database error'))
      });

      await userController.updateProfile(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Server error',
        error: 'Database error'
      });
    });
  });

  describe('getAllUsers', () => {
    it('should get all users successfully', async () => {
      const mockUsers = [
        { _id: 'user1', username: 'user1', email: 'user1@example.com', role: 'user' },
        { _id: 'user2', username: 'user2', email: 'user2@example.com', role: 'admin' }
      ];

      User.find.mockReturnValue({
        select: jest.fn().mockResolvedValue(mockUsers)
      });

      await userController.getAllUsers(req, res);

      expect(User.find).toHaveBeenCalled();
      expect(res.json).toHaveBeenCalledWith({
        count: 2,
        users: mockUsers
      });
    });

    it('should handle server errors', async () => {
      User.find.mockReturnValue({
        select: jest.fn().mockRejectedValue(new Error('Database error'))
      });

      await userController.getAllUsers(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Server error',
        error: 'Database error'
      });
    });
  });

  describe('deleteUser', () => {
    it('should delete user successfully', async () => {
      req.params.id = 'user456';

      User.findByIdAndDelete.mockResolvedValue(true);

      await userController.deleteUser(req, res);

      expect(User.findByIdAndDelete).toHaveBeenCalledWith('user456');
      expect(res.json).toHaveBeenCalledWith({ message: 'User deleted successfully' });
    });

    it('should handle server errors', async () => {
      req.params.id = 'user456';

      User.findByIdAndDelete.mockRejectedValue(new Error('Database error'));

      await userController.deleteUser(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Server error',
        error: 'Database error'
      });
    });
  });

  describe('updateUserRole', () => {
    it('should update user role successfully', async () => {
      req.params.id = 'user456';
      req.body.role = 'admin';

      const mockUpdatedUser = {
        _id: 'user456',
        username: 'testuser',
        email: 'test@example.com',
        role: 'admin'
      };

      User.findByIdAndUpdate.mockReturnValue({
        select: jest.fn().mockResolvedValue(mockUpdatedUser)
      });

      await userController.updateUserRole(req, res);

      expect(User.findByIdAndUpdate).toHaveBeenCalledWith(
        'user456',
        { role: 'admin' },
        { new: true }
      );
      expect(res.json).toHaveBeenCalledWith({
        message: 'User role updated successfully',
        user: mockUpdatedUser
      });
    });

    it('should return error for invalid role', async () => {
      req.params.id = 'user456';
      req.body.role = 'invalidrole';

      await userController.updateUserRole(req, res);

      expect(User.findByIdAndUpdate).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ message: 'Invalid role' });
    });

    it('should accept admin role', async () => {
      req.params.id = 'user456';
      req.body.role = 'admin';

      const mockUpdatedUser = {
        _id: 'user456',
        role: 'admin'
      };

      User.findByIdAndUpdate.mockReturnValue({
        select: jest.fn().mockResolvedValue(mockUpdatedUser)
      });

      await userController.updateUserRole(req, res);

      expect(res.json).toHaveBeenCalled();
    });

    it('should accept user role', async () => {
      req.params.id = 'user456';
      req.body.role = 'user';

      const mockUpdatedUser = {
        _id: 'user456',
        role: 'user'
      };

      User.findByIdAndUpdate.mockReturnValue({
        select: jest.fn().mockResolvedValue(mockUpdatedUser)
      });

      await userController.updateUserRole(req, res);

      expect(res.json).toHaveBeenCalled();
    });

    it('should handle server errors', async () => {
      req.params.id = 'user456';
      req.body.role = 'admin';

      User.findByIdAndUpdate.mockReturnValue({
        select: jest.fn().mockRejectedValue(new Error('Database error'))
      });

      await userController.updateUserRole(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Server error',
        error: 'Database error'
      });
    });
  });
});

