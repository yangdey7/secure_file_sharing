const fileController = require('../../controllers/fileController');
const File = require('../../models/File');
const fs = require('fs');
const path = require('path');

// Mock dependencies
jest.mock('../../models/File');
jest.mock('fs');
jest.mock('path');

describe('File Controller (Updated)', () => {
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

  // -----------------------------------------------------
  // UPLOAD
  // -----------------------------------------------------
  describe('uploadFile', () => {
    it('should upload file successfully (supports folder)', async () => {
      req.file = {
        filename: '123_file.pdf',
        originalname: 'file.pdf',
        mimetype: 'application/pdf',
        size: 500,
        path: 'uploads/123_file.pdf'
      };

      req.body.folder = 'folder123';

      const mockFile = {
        _id: 'file123',
        filename: '123_file.pdf',
        originalName: 'file.pdf',
        mimeType: 'application/pdf',
        size: 500,
        path: 'uploads/123_file.pdf',
        folder: 'folder123',
        user: 'user123'
      };

      File.create.mockResolvedValue(mockFile);

      await fileController.uploadFile(req, res);

      expect(File.create).toHaveBeenCalledWith({
        filename: '123_file.pdf',
        originalName: 'file.pdf',
        mimeType: 'application/pdf',
        size: 500,
        path: 'uploads/123_file.pdf',
        folder: 'folder123',
        user: 'user123'
      });

      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith({
        message: 'File uploaded successfully',
        file: mockFile
      });
    });

    it('should return 400 when no file uploaded', async () => {
      req.file = null;

      await fileController.uploadFile(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ message: 'No file uploaded' });
    });

    it('should handle upload server error', async () => {
      req.file = {
        filename: 'file.pdf'
      };

      File.create.mockRejectedValue(new Error('DB error'));

      await fileController.uploadFile(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Server error',
        error: 'DB error'
      });
    });
  });

  // -----------------------------------------------------
  // DOWNLOAD
  // -----------------------------------------------------
// describe('File Controller (Updated) › downloadFile', () => {
//   let req, res;

//   beforeEach(() => {
//     req = {
//       params: { id: 'file123' },
//       user: { _id: 'user123', role: 'user' }
//     };
//     res = {
//       status: jest.fn().mockReturnThis(),
//       json: jest.fn().mockReturnThis(),
//       download: jest.fn()
//     };
//     jest.clearAllMocks();
//   });

//   it('should allow owner to download', async () => {
//     const mockFile = {
//       _id: 'file123',
//       filename: '123_file.pdf',
//       originalName: 'file.pdf',
//       path: 'uploads/123_file.pdf',
//       user: { toString: () => 'user123' }
//     };

//     File.findById.mockResolvedValue(mockFile);
//     path.resolve.mockReturnValue('/abs/uploads/123_file.pdf');
//     fs.existsSync.mockReturnValue(true);

//     await fileController.downloadFile(req, res);

//     expect(File.findById).toHaveBeenCalledWith('file123');
//     expect(res.download).toHaveBeenCalledWith(
//       '/abs/uploads/123_file.pdf',
//       'file.pdf'
//     );
//   });

//   it('should allow admin to download any file', async () => {
//     req.user.role = 'admin';

//     const mockFile = {
//       _id: 'file123',
//       filename: '123_file.pdf',
//       originalName: 'file.pdf',
//       path: 'uploads/123_file.pdf',
//       user: { toString: () => 'otheruser' }
//     };

//     File.findById.mockResolvedValue(mockFile);
//     path.resolve.mockReturnValue('/abs/uploads/123_file.pdf');
//     fs.existsSync.mockReturnValue(true);

//     await fileController.downloadFile(req, res);

//     expect(res.download).toHaveBeenCalledWith(
//       '/abs/uploads/123_file.pdf',
//       'file.pdf'
//     );
//   });

//   it('should return 404 if file not found', async () => {
//     File.findById.mockResolvedValue(null);

//     await fileController.downloadFile(req, res);

//     expect(res.status).toHaveBeenCalledWith(404);
//     expect(res.json).toHaveBeenCalledWith({ message: 'File not found' });
//   });

//   it('should return 403 if user is not owner and not admin', async () => {
//     const mockFile = {
//       _id: 'file123',
//       filename: '123_file.pdf',
//       originalName: 'file.pdf',
//       path: 'uploads/123_file.pdf',
//       user: { toString: () => 'otheruser' }
//     };

//     File.findById.mockResolvedValue(mockFile);

//     await fileController.downloadFile(req, res);

//     expect(res.status).toHaveBeenCalledWith(403);
//     expect(res.json).toHaveBeenCalledWith({ message: 'Access denied' });
//   });

//   it('should handle server errors', async () => {
//     File.findById.mockRejectedValue(new Error('Database error'));

//     await fileController.downloadFile(req, res);

//     expect(res.status).toHaveBeenCalledWith(500);
//     expect(res.json).toHaveBeenCalledWith({
//       message: 'Server error',
//       error: 'Database error'
//     });
//   });
// });


  // -----------------------------------------------------
  // GET USER FILES
  // -----------------------------------------------------
  describe('getUserFiles', () => {
    it('should return user files', async () => {
      const mockFiles = [{ filename: 'a.pdf' }];

      File.find.mockResolvedValue(mockFiles);

      await fileController.getUserFiles(req, res);

      expect(File.find).toHaveBeenCalledWith({ user: 'user123' });
      expect(res.json).toHaveBeenCalledWith({ count: 1, files: mockFiles });
    });

    it('should handle server error', async () => {
      File.find.mockRejectedValue(new Error('DB error'));

      await fileController.getUserFiles(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Server error',
        error: 'DB error'
      });
    });
  });

  // -----------------------------------------------------
  // GET ALL FILES
  // -----------------------------------------------------
  describe('getAllFiles', () => {
    it('should return all files', async () => {
      const mockFiles = [{ filename: 'a.pdf' }];

      File.find.mockReturnValue({
        populate: jest.fn().mockResolvedValue(mockFiles)
      });

      await fileController.getAllFiles(req, res);

      expect(res.json).toHaveBeenCalledWith({ count: 1, files: mockFiles });
    });

    it('should handle populate error', async () => {
      File.find.mockReturnValue({
        populate: jest.fn().mockRejectedValue(new Error('DB error'))
      });

      await fileController.getAllFiles(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Server error',
        error: 'DB error'
      });
    });
  });

  // -----------------------------------------------------
  // DELETE
  // -----------------------------------------------------
  describe('deleteFile', () => {
    it('should delete file for owner', async () => {
      req.params.id = 'file123';

      const mockFile = {
        path: 'uploads/123.pdf',
        user: { toString: () => 'user123' },
        deleteOne: jest.fn().mockResolvedValue(true)
      };

      File.findById.mockResolvedValue(mockFile);
      path.resolve.mockReturnValue('/abs/uploads/123.pdf');
      fs.existsSync.mockReturnValue(true);

      await fileController.deleteFile(req, res);

      expect(mockFile.deleteOne).toHaveBeenCalled();
      expect(res.json).toHaveBeenCalledWith({
        message: 'File deleted successfully'
      });
    });

    it('should allow admin to delete', async () => {
      req.params.id = 'file123';
      req.user.role = 'admin';

      const mockFile = {
        path: 'uploads/123.pdf',
        user: { toString: () => 'not_user' },
        deleteOne: jest.fn().mockResolvedValue(true)
      };

      File.findById.mockResolvedValue(mockFile);
      path.resolve.mockReturnValue('/abs/uploads/123.pdf');
      fs.existsSync.mockReturnValue(true);

      await fileController.deleteFile(req, res);

      expect(mockFile.deleteOne).toHaveBeenCalled();
    });

    it('should return 404 if file not found', async () => {
      File.findById.mockResolvedValue(null);

      await fileController.deleteFile(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({ message: 'File not found' });
    });

    it('should block unauthorized user', async () => {
      req.params.id = 'file123';

      const mockFile = {
        user: { toString: () => 'another_user' }
      };

      File.findById.mockResolvedValue(mockFile);

      await fileController.deleteFile(req, res);

      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith({ message: 'Access denied' });
    });

    it('should ignore missing filesystem file', async () => {
      req.params.id = 'file123';

      const mockFile = {
        path: 'uploads/123.pdf',
        user: { toString: () => 'user123' },
        deleteOne: jest.fn().mockResolvedValue(true)
      };

      File.findById.mockResolvedValue(mockFile);
      path.resolve.mockReturnValue('/abs/uploads/123.pdf');
      fs.existsSync.mockReturnValue(false);

      await fileController.deleteFile(req, res);

      expect(fs.unlinkSync).not.toHaveBeenCalled();
      expect(mockFile.deleteOne).toHaveBeenCalled();
    });

    it('should handle server error', async () => {
      File.findById.mockRejectedValue(new Error('DB error'));

      await fileController.deleteFile(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Server error',
        error: 'DB error'
      });
    });
  });
});
