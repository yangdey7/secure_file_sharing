// Mock mongoose before requiring models
jest.mock('mongoose', () => {
  const mockSchema = jest.fn();
  mockSchema.Types = {
    ObjectId: jest.fn()
  };
  
  const mockMongoose = {
    Schema: mockSchema,
    model: jest.fn(),
    connect: jest.fn(),
    connection: {
      on: jest.fn(),
      once: jest.fn()
    }
  };
  return mockMongoose;
});

// Mock models with factory functions that return mock objects
jest.mock('../../models/Folder', () => {
  return {
    create: jest.fn(),
    find: jest.fn(),
    findById: jest.fn(),
    findByIdAndDelete: jest.fn()
  };
}, { virtual: true });

jest.mock('../../models/File', () => {
  return {
    find: jest.fn()
  };
}, { virtual: true });

const fs = require('fs');
const path = require('path');

// Mock fs and path
jest.mock('fs');
jest.mock('path');

// Now require the models and controller after mocks are set up
const Folder = require('../../models/Folder');
const File = require('../../models/File');
const folderController = require('../../controllers/folderController');

describe('Folder Controller', () => {
  let req, res;

  beforeEach(() => {
    req = {
      body: {},
      params: {},
      user: {
        _id: 'user123',
        role: 'user'
      }
    };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis()
    };
    jest.clearAllMocks();
  });

  describe('createFolder', () => {
    it('should create folder successfully', async () => {
      req.body = {
        name: 'My Folder',
        parent: null
      };

      const mockFolder = {
        _id: 'folder123',
        name: 'My Folder',
        parent: null,
        user: 'user123'
      };

      Folder.create.mockResolvedValue(mockFolder);

      await folderController.createFolder(req, res);

      expect(Folder.create).toHaveBeenCalledWith({
        name: 'My Folder',
        parent: null,
        user: 'user123'
      });
      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Folder created',
        folder: mockFolder
      });
    });

    it('should create folder with parent', async () => {
      req.body = {
        name: 'Sub Folder',
        parent: 'parent123'
      };

      const mockFolder = {
        _id: 'folder123',
        name: 'Sub Folder',
        parent: 'parent123',
        user: 'user123'
      };

      Folder.create.mockResolvedValue(mockFolder);

      await folderController.createFolder(req, res);

      expect(Folder.create).toHaveBeenCalledWith({
        name: 'Sub Folder',
        parent: 'parent123',
        user: 'user123'
      });
    });

    it('should handle server errors', async () => {
      req.body = {
        name: 'My Folder'
      };

      Folder.create.mockRejectedValue(new Error('Database error'));

      await folderController.createFolder(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Server error',
        error: 'Database error'
      });
    });
  });

  describe('getRootFolders', () => {
    it('should get root folders and files', async () => {
      const mockFolders = [
        { _id: 'folder1', name: 'Folder 1', parent: null, user: 'user123' }
      ];
      const mockFiles = [
        { _id: 'file1', filename: 'file1.pdf', folder: null, user: 'user123' }
      ];

      Folder.find.mockResolvedValue(mockFolders);
      File.find.mockResolvedValue(mockFiles);

      await folderController.getRootFolders(req, res);

      expect(Folder.find).toHaveBeenCalledWith({
        parent: null,
        user: 'user123'
      });
      expect(File.find).toHaveBeenCalledWith({
        folder: null,
        user: 'user123'
      });
      expect(res.json).toHaveBeenCalledWith({
        folderId: null,
        folders: mockFolders,
        files: mockFiles
      });
    });

    it('should handle server errors', async () => {
      Folder.find.mockRejectedValue(new Error('Database error'));

      await folderController.getRootFolders(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Server error',
        error: 'Database error'
      });
    });
  });

  describe('getFolderContents', () => {
    it('should get folder contents', async () => {
      req.params.id = 'folder123';

      const mockFolders = [
        { _id: 'subfolder1', name: 'Sub Folder 1', parent: 'folder123' }
      ];
      const mockFiles = [
        { _id: 'file1', filename: 'file1.pdf', folder: 'folder123' }
      ];

      Folder.find.mockResolvedValue(mockFolders);
      File.find.mockResolvedValue(mockFiles);

      await folderController.getFolderContents(req, res);

      expect(Folder.find).toHaveBeenCalledWith({
        parent: 'folder123',
        user: 'user123'
      });
      expect(File.find).toHaveBeenCalledWith({
        folder: 'folder123',
        user: 'user123'
      });
      expect(res.json).toHaveBeenCalledWith({
        folderId: 'folder123',
        folders: mockFolders,
        files: mockFiles
      });
    });

    it('should handle server errors', async () => {
      req.params.id = 'folder123';

      Folder.find.mockRejectedValue(new Error('Database error'));

      await folderController.getFolderContents(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Server error',
        error: 'Database error'
      });
    });
  });

  describe('renameFolder', () => {
    it('should rename folder successfully', async () => {
      req.params.id = 'folder123';
      req.body.newName = 'Renamed Folder';

      const mockFolder = {
        _id: 'folder123',
        name: 'Old Name',
        user: { toString: () => 'user123' },
        save: jest.fn().mockResolvedValue(true)
      };

      Folder.findById.mockResolvedValue(mockFolder);

      await folderController.renameFolder(req, res);

      expect(Folder.findById).toHaveBeenCalledWith('folder123');
      expect(mockFolder.name).toBe('Renamed Folder');
      expect(mockFolder.save).toHaveBeenCalled();
      expect(res.json).toHaveBeenCalledWith({
        message: 'Folder renamed',
        folder: mockFolder
      });
    });

    it('should return 404 if folder not found', async () => {
      req.params.id = 'folder123';
      req.body.newName = 'Renamed Folder';

      Folder.findById.mockResolvedValue(null);

      await folderController.renameFolder(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({ message: 'Folder not found' });
    });

    it('should return 403 if user is not owner', async () => {
      req.params.id = 'folder123';
      req.body.newName = 'Renamed Folder';

      const mockFolder = {
        _id: 'folder123',
        user: { toString: () => 'otheruser' }
      };

      Folder.findById.mockResolvedValue(mockFolder);

      await folderController.renameFolder(req, res);

      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith({ message: 'Access denied' });
    });

    it('should handle server errors', async () => {
      req.params.id = 'folder123';
      req.body.newName = 'Renamed Folder';

      Folder.findById.mockRejectedValue(new Error('Database error'));

      await folderController.renameFolder(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Server error',
        error: 'Database error'
      });
    });
  });

  describe('deleteFolder', () => {
    it('should delete folder and contents recursively', async () => {
      req.params.id = 'folder123';

      const fs = require('fs');
      const path = require('path');

      const mockFolder = {
        _id: 'folder123',
        name: 'My Folder',
        user: { toString: () => 'user123' }
      };

      const mockSubFolder = {
        _id: 'subfolder123',
        name: 'Sub Folder',
        parent: 'folder123'
      };

      const mockFile = {
        _id: 'file123',
        path: 'uploads/file123.pdf',
        deleteOne: jest.fn().mockResolvedValue(true)
      };

      Folder.findById.mockResolvedValue(mockFolder);
      
      // First call: find subfolders of folder123
      // Second call: find subfolders of subfolder123 (none)
      Folder.find
        .mockResolvedValueOnce([mockSubFolder])
        .mockResolvedValueOnce([]);
      
      // First call: find files in folder123
      // Second call: find files in subfolder123
      File.find
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([mockFile]);

      path.resolve.mockReturnValue('/absolute/path/uploads/file123.pdf');
      fs.existsSync.mockReturnValue(true);
      fs.unlinkSync.mockReturnValue(undefined);

      Folder.findByIdAndDelete = jest.fn().mockResolvedValue(true);

      await folderController.deleteFolder(req, res);

      expect(Folder.findById).toHaveBeenCalledWith('folder123');
      expect(mockFile.deleteOne).toHaveBeenCalled();
      expect(res.json).toHaveBeenCalledWith({ message: 'Folder and contents deleted' });
    });

    it('should return 404 if folder not found', async () => {
      req.params.id = 'folder123';

      Folder.findById.mockResolvedValue(null);

      await folderController.deleteFolder(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({ message: 'Folder not found' });
    });

    it('should return 403 if user is not owner', async () => {
      req.params.id = 'folder123';

      const mockFolder = {
        _id: 'folder123',
        user: { toString: () => 'otheruser' }
      };

      Folder.findById.mockResolvedValue(mockFolder);

      await folderController.deleteFolder(req, res);

      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith({ message: 'Access denied' });
    });

    it('should handle server errors', async () => {
      req.params.id = 'folder123';

      Folder.findById.mockRejectedValue(new Error('Database error'));

      await folderController.deleteFolder(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Server error',
        error: 'Database error'
      });
    });
  });
});

