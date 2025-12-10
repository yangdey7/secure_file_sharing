const fileController = require('../../controllers/fileController');
const File = require('../../models/File');
const fs = require('fs');
const path = require('path');

// Mock dependencies
jest.mock('../../models/File');
jest.mock('fs');
jest.mock('path');

describe('File Controller', () => {
  let req, res;

  beforeEach(() => {
    req = {
      file: null,
      body: {},
      params: {},
      user: {
        _id: 'user123',
        role: 'user'
      }
    };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
      download: jest.fn().mockReturnThis()
    };
    jest.clearAllMocks();
  });

  describe('uploadFile', () => {
    it('should upload file successfully', async () => {
      req.file = {
        filename: '1234567890_file.pdf',
        originalname: 'file.pdf',
        mimetype: 'application/pdf',
        size: 1024,
        path: 'uploads/1234567890_file.pdf'
      };
      req.body.folder = null;

      const mockFile = {
        _id: 'file123',
        filename: '1234567890_file.pdf',
        originalName: 'file.pdf',
        mimeType: 'application/pdf',
        size: 1024,
        path: 'uploads/1234567890_file.pdf',
        user: 'user123'
      };

      File.create.mockResolvedValue(mockFile);

      await fileController.uploadFile(req, res);

      expect(File.create).toHaveBeenCalledWith({
        filename: '1234567890_file.pdf',
        originalName: 'file.pdf',
        mimeType: 'application/pdf',
        size: 1024,
        path: 'uploads/1234567890_file.pdf',
        user: 'user123',
        folder: null
      });
      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith({
        message: 'File uploaded successfully',
        file: mockFile
      });
    });

    it('should return error if no file uploaded', async () => {
      req.file = null;

      await fileController.uploadFile(req, res);

      expect(File.create).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ message: 'No file uploaded' });
    });

    it('should handle server errors', async () => {
      req.file = {
        filename: '1234567890_file.pdf',
        originalname: 'file.pdf',
        mimetype: 'application/pdf',
        size: 1024,
        path: 'uploads/1234567890_file.pdf'
      };

      File.create.mockRejectedValue(new Error('Database error'));

      await fileController.uploadFile(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Server error',
        error: 'Database error'
      });
    });
  });

  describe('downloadFile', () => {
    it('should download file successfully for owner', async () => {
      req.params.id = 'file123';

      const mockFile = {
        _id: 'file123',
        filename: '1234567890_file.pdf',
        originalName: 'file.pdf',
        path: 'uploads/1234567890_file.pdf',
        user: { toString: () => 'user123' }
      };

      File.findById.mockResolvedValue(mockFile);
      path.resolve.mockReturnValue('/absolute/path/uploads/1234567890_file.pdf');

      await fileController.downloadFile(req, res);

      expect(File.findById).toHaveBeenCalledWith('file123');
      expect(path.resolve).toHaveBeenCalledWith('uploads/1234567890_file.pdf');
      expect(res.download).toHaveBeenCalledWith(
        '/absolute/path/uploads/1234567890_file.pdf',
        'file.pdf'
      );
    });

    it('should allow admin to download any file', async () => {
      req.params.id = 'file123';
      req.user.role = 'admin';

      const mockFile = {
        _id: 'file123',
        filename: '1234567890_file.pdf',
        originalName: 'file.pdf',
        path: 'uploads/1234567890_file.pdf',
        user: { toString: () => 'otheruser' }
      };

      File.findById.mockResolvedValue(mockFile);
      path.resolve.mockReturnValue('/absolute/path/uploads/1234567890_file.pdf');

      await fileController.downloadFile(req, res);

      expect(res.download).toHaveBeenCalled();
    });

    it('should return 404 if file not found', async () => {
      req.params.id = 'file123';

      File.findById.mockResolvedValue(null);

      await fileController.downloadFile(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({ message: 'File not found' });
    });

    it('should return 403 if user is not owner and not admin', async () => {
      req.params.id = 'file123';

      const mockFile = {
        _id: 'file123',
        user: { toString: () => 'otheruser' }
      };

      File.findById.mockResolvedValue(mockFile);

      await fileController.downloadFile(req, res);

      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith({ message: 'Access denied' });
    });

    it('should handle server errors', async () => {
      req.params.id = 'file123';

      File.findById.mockRejectedValue(new Error('Database error'));

      await fileController.downloadFile(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Server error',
        error: 'Database error'
      });
    });
  });

  describe('getUserFiles', () => {
    it('should get all user files', async () => {
      const mockFiles = [
        { _id: 'file1', filename: 'file1.pdf', user: 'user123' },
        { _id: 'file2', filename: 'file2.pdf', user: 'user123' }
      ];

      File.find.mockResolvedValue(mockFiles);

      await fileController.getUserFiles(req, res);

      expect(File.find).toHaveBeenCalledWith({ user: 'user123' });
      expect(res.json).toHaveBeenCalledWith({
        count: 2,
        files: mockFiles
      });
    });

    it('should handle server errors', async () => {
      File.find.mockRejectedValue(new Error('Database error'));

      await fileController.getUserFiles(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Server error',
        error: 'Database error'
      });
    });
  });

  describe('getAllFiles', () => {
    it('should get all files with user details', async () => {
      const mockFiles = [
        {
          _id: 'file1',
          filename: 'file1.pdf',
          user: { username: 'user1', email: 'user1@example.com', role: 'user' }
        }
      ];

      File.find.mockReturnValue({
        populate: jest.fn().mockResolvedValue(mockFiles)
      });

      await fileController.getAllFiles(req, res);

      expect(File.find).toHaveBeenCalled();
      expect(res.json).toHaveBeenCalledWith({
        count: 1,
        files: mockFiles
      });
    });

    it('should handle server errors', async () => {
      File.find.mockReturnValue({
        populate: jest.fn().mockRejectedValue(new Error('Database error'))
      });

      await fileController.getAllFiles(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Server error',
        error: 'Database error'
      });
    });
  });

  describe('deleteFile', () => {
    it('should delete file successfully for owner', async () => {
      req.params.id = 'file123';

      const mockFile = {
        _id: 'file123',
        path: 'uploads/1234567890_file.pdf',
        user: { toString: () => 'user123' },
        deleteOne: jest.fn().mockResolvedValue(true)
      };

      File.findById.mockResolvedValue(mockFile);
      path.resolve.mockReturnValue('/absolute/path/uploads/1234567890_file.pdf');
      fs.existsSync.mockReturnValue(true);
      fs.unlinkSync.mockReturnValue(undefined);

      await fileController.deleteFile(req, res);

      expect(File.findById).toHaveBeenCalledWith('file123');
      expect(fs.existsSync).toHaveBeenCalledWith('/absolute/path/uploads/1234567890_file.pdf');
      expect(fs.unlinkSync).toHaveBeenCalledWith('/absolute/path/uploads/1234567890_file.pdf');
      expect(mockFile.deleteOne).toHaveBeenCalled();
      expect(res.json).toHaveBeenCalledWith({ message: 'File deleted successfully' });
    });

    it('should allow admin to delete any file', async () => {
      req.params.id = 'file123';
      req.user.role = 'admin';

      const mockFile = {
        _id: 'file123',
        path: 'uploads/1234567890_file.pdf',
        user: { toString: () => 'otheruser' },
        deleteOne: jest.fn().mockResolvedValue(true)
      };

      File.findById.mockResolvedValue(mockFile);
      path.resolve.mockReturnValue('/absolute/path/uploads/1234567890_file.pdf');
      fs.existsSync.mockReturnValue(true);

      await fileController.deleteFile(req, res);

      expect(mockFile.deleteOne).toHaveBeenCalled();
    });

    it('should return 404 if file not found', async () => {
      req.params.id = 'file123';

      File.findById.mockResolvedValue(null);

      await fileController.deleteFile(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({ message: 'File not found' });
    });

    it('should return 403 if user is not owner and not admin', async () => {
      req.params.id = 'file123';

      const mockFile = {
        _id: 'file123',
        user: { toString: () => 'otheruser' }
      };

      File.findById.mockResolvedValue(mockFile);

      await fileController.deleteFile(req, res);

      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith({ message: 'Access denied' });
    });

    it('should not throw error if file does not exist on filesystem', async () => {
      req.params.id = 'file123';

      const mockFile = {
        _id: 'file123',
        path: 'uploads/1234567890_file.pdf',
        user: { toString: () => 'user123' },
        deleteOne: jest.fn().mockResolvedValue(true)
      };

      File.findById.mockResolvedValue(mockFile);
      path.resolve.mockReturnValue('/absolute/path/uploads/1234567890_file.pdf');
      fs.existsSync.mockReturnValue(false);

      await fileController.deleteFile(req, res);

      expect(fs.unlinkSync).not.toHaveBeenCalled();
      expect(mockFile.deleteOne).toHaveBeenCalled();
    });

    it('should handle server errors', async () => {
      req.params.id = 'file123';

      File.findById.mockRejectedValue(new Error('Database error'));

      await fileController.deleteFile(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Server error',
        error: 'Database error'
      });
    });
  });
});

