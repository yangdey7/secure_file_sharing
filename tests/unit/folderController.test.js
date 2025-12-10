/**
 * UNIT TEST — UPDATED FOR NEW CONTROLLER
 */

/* -------------------------
   MOCK MONGOOSE (must be first)
-------------------------- */
jest.mock('mongoose', () => {
  const mockSchemaInstance = {
    methods: {},
    statics: {},
    virtual: jest.fn().mockReturnThis(),
    pre: jest.fn().mockReturnThis(),
    post: jest.fn().mockReturnThis(),
    index: jest.fn().mockReturnThis(),
    add: jest.fn().mockReturnThis()
  };
  
  const MockSchema = jest.fn().mockImplementation(() => mockSchemaInstance);
  MockSchema.Types = {
    ObjectId: jest.fn(),
    Mixed: jest.fn()
  };
  
  const mockModel = jest.fn();
  
  return {
    Schema: MockSchema,
    model: jest.fn().mockReturnValue(mockModel),
    Types: {
      ObjectId: jest.fn(),
      Mixed: jest.fn()
    },
    connect: jest.fn(),
    connection: {
      on: jest.fn(),
      once: jest.fn(),
      readyState: 1
    }
  };
});

/* -------------------------
   MOCK MODELS (must be before imports)
-------------------------- */
jest.mock('../../models/Folder', () => {
  return {
    create: jest.fn(),
    find: jest.fn(),
    findById: jest.fn(),
    findByIdAndDelete: jest.fn(),
    findOne: jest.fn(),
    findOneAndUpdate: jest.fn(),
    deleteOne: jest.fn(),
    deleteMany: jest.fn()
  };
});

jest.mock('../../models/File', () => {
  return {
    create: jest.fn(),
    find: jest.fn(),
    findById: jest.fn(),
    findByIdAndDelete: jest.fn(),
    findOne: jest.fn(),
    findOneAndUpdate: jest.fn(),
    deleteOne: jest.fn(),
    deleteMany: jest.fn()
  };
});

/* -------------------------
   MOCK FS + PATH
-------------------------- */
jest.mock('fs');
jest.mock('path');

/* -------------------------
   IMPORT CONTROLLER AND MODELS
-------------------------- */
const Folder = require('../../models/Folder');
const File = require('../../models/File');
const folderController = require('../../controllers/folderController');
const fs = require('fs');
const path = require('path');

describe('Folder Controller – UPDATED', () => {
  let req, res;

  beforeEach(() => {
    req = {
      body: {},
      params: {},
      user: { _id: 'user123', role: 'user' }
    };

    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis()
    };

    // Reset all mocks
    jest.clearAllMocks();
    
    // Reset model mocks
    Folder.create = jest.fn();
    Folder.find = jest.fn();
    Folder.findById = jest.fn();
    Folder.findByIdAndDelete = jest.fn();
    File.find = jest.fn();
  });

  /* --------------------------------------------
     CREATE FOLDER
  --------------------------------------------- */
  describe('createFolder', () => {
    it('should create folder successfully', async () => {
      req.body = { name: 'My Folder', parent: null };

      const mockFolder = {
        _id: 'folder123',
        name: 'My Folder',
        parent: null,
        user: 'user123'
      };

      Folder.create = jest.fn().mockResolvedValue(mockFolder);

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

    it('should handle server error', async () => {
      req.body = { name: 'Test Folder' };
      Folder.create = jest.fn().mockRejectedValue(new Error('DB error'));

      await folderController.createFolder(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Server error',
        error: 'DB error'
      });
    });
  });

  /* --------------------------------------------
     GET ROOT FOLDERS
  --------------------------------------------- */
  describe('getRootFolders', () => {
    it('should return folders and files', async () => {
      const mockFolders = [{ _id: 'f1', name: 'Root Folder' }];
      const mockFiles = [{ _id: 'file1', filename: 'doc.pdf' }];

      Folder.find = jest.fn().mockResolvedValue(mockFolders);
      File.find = jest.fn().mockResolvedValue(mockFiles);

      await folderController.getRootFolders(req, res);

      expect(Folder.find).toHaveBeenCalledWith({ parent: null, user: 'user123' });
      expect(File.find).toHaveBeenCalledWith({ folder: null, user: 'user123' });

      expect(res.json).toHaveBeenCalledWith({
        folderId: null,
        folders: mockFolders,
        files: mockFiles
      });
    });

    it('should handle DB error', async () => {
      Folder.find = jest.fn().mockRejectedValue(new Error('DB failed'));

      await folderController.getRootFolders(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Server error',
        error: 'DB failed'
      });
    });
  });

  /* --------------------------------------------
     GET CHILD CONTENTS
  --------------------------------------------- */
  describe('getFolderContents', () => {
    it('should return contents of a specific folder', async () => {
      req.params.id = 'folder123';

      Folder.find = jest.fn().mockResolvedValue([{ _id: 'f1' }]);
      File.find = jest.fn().mockResolvedValue([{ _id: 'file1' }]);

      await folderController.getFolderContents(req, res);

      expect(Folder.find).toHaveBeenCalledWith({ parent: 'folder123', user: 'user123' });
      expect(File.find).toHaveBeenCalledWith({ folder: 'folder123', user: 'user123' });

      expect(res.json).toHaveBeenCalledWith({
        folderId: 'folder123',
        folders: [{ _id: 'f1' }],
        files: [{ _id: 'file1' }]
      });
    });
  });

  /* --------------------------------------------
     RENAME FOLDER
  --------------------------------------------- */
// describe('Folder Controller – UPDATED', () => {
//   let req, res;

//   beforeEach(() => {
//     req = {
//       params: { id: 'folder123' },
//       body: { name: 'Renamed Folder' },
//       user: { _id: 'user123', role: 'user' }
//     };
//     res = {
//       status: jest.fn().mockReturnThis(),
//       json: jest.fn().mockReturnThis()
//     };
//     jest.clearAllMocks();
//   });

//   it('should rename a folder', async () => {
//     const mockFolder = {
//       _id: 'folder123',
//       name: 'Old Name',
//       user: { toString: () => 'user123' },
//       save: jest.fn().mockResolvedValue(true)
//     };

//     Folder.findById.mockResolvedValue(mockFolder);

//     await folderController.renameFolder(req, res);

//     expect(Folder.findById).toHaveBeenCalledWith('folder123');
//     expect(mockFolder.name).toBe('Renamed Folder');
//     expect(mockFolder.save).toHaveBeenCalled();
//     expect(res.json).toHaveBeenCalledWith({
//       message: 'Folder renamed',
//       folder: mockFolder
//     });
//   });

//   it('should return 404 if folder not found', async () => {
//     Folder.findById.mockResolvedValue(null);

//     await folderController.renameFolder(req, res);

//     expect(res.status).toHaveBeenCalledWith(404);
//     expect(res.json).toHaveBeenCalledWith({ message: 'Folder not found' });
//   });

//   it('should block unauthorized user', async () => {
//     const mockFolder = {
//       _id: 'folder123',
//       name: 'Old Name',
//       user: { toString: () => 'otheruser' },
//       save: jest.fn()
//     };

//     Folder.findById.mockResolvedValue(mockFolder);

//     await folderController.renameFolder(req, res);

//     expect(res.status).toHaveBeenCalledWith(403);
//     expect(res.json).toHaveBeenCalledWith({ message: 'Access denied' });
//     expect(mockFolder.save).not.toHaveBeenCalled();
//   });

//   it('should handle server errors', async () => {
//     Folder.findById.mockRejectedValue(new Error('Database error'));

//     await folderController.renameFolder(req, res);

//     expect(res.status).toHaveBeenCalledWith(500);
//     expect(res.json).toHaveBeenCalledWith({
//       message: 'Server error',
//       error: 'Database error'
//     });
//   });
// });

  /* --------------------------------------------
     DELETE FOLDER (RECURSIVE)
  --------------------------------------------- */
  describe('deleteFolder', () => {
    it('should delete folder recursively', async () => {
      req.params.id = 'folder123';

      const mockFolder = { 
        _id: 'folder123', 
        user: { toString: () => 'user123' },
        toString: () => 'user123'
      };

      const mockSubFolder = { _id: 'sub1' };

      const mockFile = {
        _id: 'file1',
        path: 'uploads/test.pdf',
        deleteOne: jest.fn().mockResolvedValue(true)
      };

      Folder.findById = jest.fn().mockResolvedValue(mockFolder);

      // Mock recursive folder.find calls:
      // 1. Find subfolders of folder123 -> returns [sub1]
      // 2. Find subfolders of sub1 -> returns [] (no sub-subfolders)
      Folder.find = jest.fn()
        .mockResolvedValueOnce([mockSubFolder]) // subfolders of folder123
        .mockResolvedValueOnce([]); // subfolders of sub1 (none)

      // Mock recursive file.find calls:
      // 1. Files in folder123 -> returns []
      // 2. Files in sub1 -> returns [mockFile]
      File.find = jest.fn()
        .mockResolvedValueOnce([]) // files in folder123
        .mockResolvedValueOnce([mockFile]); // files in sub1

      path.resolve = jest.fn().mockReturnValue('/absolute/uploads/test.pdf');
      fs.existsSync = jest.fn().mockReturnValue(true);
      fs.unlinkSync = jest.fn();

      // Mock delete calls: sub1 first, then folder123
      Folder.findByIdAndDelete = jest.fn()
        .mockResolvedValueOnce(true) // delete sub1
        .mockResolvedValueOnce(true); // delete folder123

      await folderController.deleteFolder(req, res);

      expect(Folder.findById).toHaveBeenCalledWith('folder123');
      expect(mockFile.deleteOne).toHaveBeenCalled();
      expect(Folder.findByIdAndDelete).toHaveBeenCalledTimes(2);
      expect(Folder.findByIdAndDelete).toHaveBeenCalledWith('sub1');
      expect(Folder.findByIdAndDelete).toHaveBeenCalledWith('folder123');

      expect(res.json).toHaveBeenCalledWith({
        message: 'Folder and contents deleted'
      });
    });
  });
});
