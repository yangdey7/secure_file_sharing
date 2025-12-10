const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const fs = require('fs');
const path = require('path');

// Import test app
const app = require('../app.js');
const User = require('../../models/User');
const File = require('../../models/File');
const Folder = require('../../models/Folder');

let mongoServer;
let agent;
let userId;

beforeAll(async () => {
  // Close any existing connections first
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }

  // Start in-memory MongoDB
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  
  // Connect to MongoDB
  await mongoose.connect(uri);

  // Create supertest agent (maintains cookies)
  agent = request.agent(app);

  // Register test user
  const registerRes = await agent
    .post('/api/auth/register')
    .send({ 
      username: 'testuser', 
      email: 'test@test.com', 
      password: 'password123' 
    });

  expect(registerRes.status).toBe(201);
  userId = registerRes.body.user._id;

  // Ensure uploads directory exists for test
  const uploadsDir = path.join(__dirname, '../../uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
}, 60000); // 60 second timeout for MongoDB setup

afterAll(async () => {
  // Clean up in reverse order
  if (mongoose.connection.readyState === 1) {
    await File.deleteMany({}).catch(() => {});
    await Folder.deleteMany({}).catch(() => {});
    await User.deleteMany({}).catch(() => {});
    await mongoose.connection.dropDatabase().catch(() => {});
  }
  await mongoose.disconnect().catch(() => {});
  if (mongoServer) {
    await mongoServer.stop().catch(() => {});
  }
});

afterEach(async () => {
  // Clean up test data after each test (only if connected)
  if (mongoose.connection.readyState === 1) {
    try {
      await File.deleteMany({});
      await Folder.deleteMany({});
    } catch (error) {
      // Ignore cleanup errors
    }
  }
});

describe('Authentication Integration', () => {
  it('should register a new user', async () => {
    const res = await agent
      .post('/api/auth/register')
      .send({
        username: 'newuser',
        email: 'newuser@test.com',
        password: 'password123'
      });

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('user');
    expect(res.body.user).toHaveProperty('_id');
    expect(res.body.user.email).toBe('newuser@test.com');
  });

  it('should login with valid credentials', async () => {
    const res = await agent
      .post('/api/auth/login')
      .send({
        email: 'test@test.com',
        password: 'password123'
      });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('user');
    expect(res.body.user.email).toBe('test@test.com');
  });

  it('should reject login with invalid credentials', async () => {
    const res = await agent
      .post('/api/auth/login')
      .send({
        email: 'test@test.com',
        password: 'wrongpassword'
      });

    expect(res.status).toBe(400);
    expect(res.body.message).toContain('Invalid');
  });
});

describe('File Management Integration', () => {
  it('should upload a file and retrieve it', async () => {
    // Create a test file buffer
    const testFileContent = Buffer.from('This is a test file content');
    const testFileName = 'testfile.txt';

    // Upload file
    const uploadRes = await agent
      .post('/api/files/upload')
      .attach('file', testFileContent, testFileName);

    expect(uploadRes.status).toBe(201);
    expect(uploadRes.body).toHaveProperty('file');
    expect(uploadRes.body.file).toHaveProperty('_id');
    expect(uploadRes.body.file.originalName).toBe(testFileName);
    
    const fileId = uploadRes.body.file._id;

    // Get user files (using 'null' as folderId for root)
    const listRes = await agent
      .get('/api/files/myfiles/null');

    expect(listRes.status).toBe(200);
    expect(listRes.body).toHaveProperty('files');
    expect(listRes.body.files).toBeInstanceOf(Array);
    expect(listRes.body.files.length).toBeGreaterThan(0);
    
    // Verify the uploaded file is in the list
    const uploadedFile = listRes.body.files.find(f => f._id === fileId);
    expect(uploadedFile).toBeDefined();
  });

  it('should delete an uploaded file', async () => {
    // Create and upload a test file
    const testFileContent = Buffer.from('Test file for deletion');
    const testFileName = 'delete-test.txt';

    const uploadRes = await agent
      .post('/api/files/upload')
      .attach('file', testFileContent, testFileName);

    expect(uploadRes.status).toBe(201);
    const fileId = uploadRes.body.file._id;

    // Delete the file
    const deleteRes = await agent
      .delete(`/api/files/${fileId}`);

    expect(deleteRes.status).toBe(200);
    expect(deleteRes.body.message).toContain('deleted');

    // Verify file is deleted
    const file = await File.findById(fileId);
    expect(file).toBeNull();
  });

  it('should create a text file', async () => {
    const createRes = await agent
      .post('/api/files/create')
      .send({
        filename: 'test-document.txt',
        content: 'This is test content for the text file'
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body).toHaveProperty('file');
    expect(createRes.body.file).toHaveProperty('_id');
  });
});

describe('Folder Management Integration', () => {
  it('should create a folder', async () => {
    const createRes = await agent
      .post('/api/folders/create')
      .send({ name: 'TestFolder' });

    expect(createRes.status).toBe(201);
    expect(createRes.body).toHaveProperty('folder');
    expect(createRes.body.folder.name).toBe('TestFolder');
    expect(createRes.body.folder).toHaveProperty('_id');
  });

  it('should get root folders', async () => {
    // Create a folder first
    const createRes = await agent
      .post('/api/folders/create')
      .send({ name: 'MyDocuments' });

    expect(createRes.status).toBe(201);
    const folderId = createRes.body.folder._id;

    // Get root folders
    const getRes = await agent
      .get('/api/folders');

    expect(getRes.status).toBe(200);
    expect(getRes.body).toHaveProperty('folders');
    expect(getRes.body.folders).toBeInstanceOf(Array);
    
    // Verify our folder is in the list
    const folder = getRes.body.folders.find(f => f._id === folderId);
    expect(folder).toBeDefined();
    expect(folder.name).toBe('MyDocuments');
  });

  it('should rename a folder', async () => {
    // Create a folder
    const createRes = await agent
      .post('/api/folders/create')
      .send({ name: 'OldName' });

    expect(createRes.status).toBe(201);
    const folderId = createRes.body.folder._id;

    // Rename the folder (expects 'name' field, not 'newName')
    const renameRes = await agent
      .put(`/api/folders/rename/${folderId}`)
      .send({ name: 'NewName' });

    expect(renameRes.status).toBe(200);
    expect(renameRes.body).toHaveProperty('folder');
    expect(renameRes.body.folder.name).toBe('NewName');
  });

  it('should delete a folder', async () => {
    // Create a folder
    const createRes = await agent
      .post('/api/folders/create')
      .send({ name: 'ToDelete' });

    expect(createRes.status).toBe(201);
    const folderId = createRes.body.folder._id;

    // Delete the folder
    const deleteRes = await agent
      .delete(`/api/folders/${folderId}`);

    expect(deleteRes.status).toBe(200);
    expect(deleteRes.body.message).toContain('deleted');

    // Verify folder is deleted
    const folder = await Folder.findById(folderId);
    expect(folder).toBeNull();
  });
});

describe('Protected Routes Integration', () => {
  it('should reject unauthenticated file upload', async () => {
    const newAgent = request.agent(app);
    const testFileContent = Buffer.from('Unauthorized test');

    const res = await newAgent
      .post('/api/files/upload')
      .attach('file', testFileContent, 'test.txt');

    expect(res.status).toBe(401);
    expect(res.body.message).toContain('authorized');
  });

  it('should reject unauthenticated folder creation', async () => {
    const newAgent = request.agent(app);

    const res = await newAgent
      .post('/api/folders/create')
      .send({ name: 'UnauthorizedFolder' });

    expect(res.status).toBe(401);
    expect(res.body.message).toContain('authorized');
  });
});
