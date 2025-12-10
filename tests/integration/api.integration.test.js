const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const fs = require('fs');
const path = require('path');

const app = require('../app');
const User = require('../../models/User');
const File = require('../../models/File');
const Folder = require('../../models/Folder');

let mongoServer;

const uploadsRoot = path.join(__dirname, '..', '..', 'uploads');

const cleanupUploads = () => {
  if (fs.existsSync(uploadsRoot)) {
    fs.rmSync(uploadsRoot, { recursive: true, force: true });
  }
};

const createAgentAndRegister = async (userData) => {
  const agent = request.agent(app);
  const res = await agent
    .post('/api/auth/register')
    .set('Content-Type', 'application/json; charset=utf-8')
    .send(userData);

  expect(res.status).toBe(201);
  expect(res.headers['set-cookie']).toBeDefined();

  // Ensure admin role is persisted and cookie refreshed
  if (userData.role === 'admin') {
    const dbUser = await User.findOne({ email: userData.email });
    if (dbUser.role !== 'admin') {
      await User.updateOne({ email: userData.email }, { role: 'admin' });
    }
    const loginRes = await agent
      .post('/api/auth/login')
      .set('Content-Type', 'application/json; charset=utf-8')
      .send({ email: userData.email, password: userData.password });
    expect(loginRes.status).toBe(200);
  }

  return { agent, res };
};

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();

  process.env.MONGO_URI = uri;

  await mongoose.connect(uri, { dbName: 'integration-tests' });
});

afterEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    File.deleteMany({}),
    Folder.deleteMany({}),
  ]);

  cleanupUploads();
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
  cleanupUploads();
});

describe('Auth and user flows', () => {
  test('registers user and accesses protected profile', async () => {
    const email = `user${Date.now()}@example.com`;

    const { agent } = await createAgentAndRegister({
      username: 'TestUser',
      email,
      password: 'Password123!',
    });

    const profileRes = await agent.get('/api/users/profile');
    expect(profileRes.status).toBe(200);
    expect(profileRes.body.user.email).toBe(email);

    const logoutRes = await agent.post('/api/auth/logout');
    expect(logoutRes.status).toBe(200);

    const unauthorized = await agent.get('/api/users/profile');
    expect(unauthorized.status).toBe(401);
  });

});

describe('File management', () => {
  test('uploads, lists, and deletes a file for the user', async () => {
    const { agent } = await createAgentAndRegister({
      username: 'FileUser',
      email: `file${Date.now()}@example.com`,
      password: 'Password123!',
    });

    const uploadRes = await agent
      .post('/api/files/upload')
      .attach('file', Buffer.from('hello world'), {
        filename: 'hello.txt',
        contentType: 'text/plain',
      });

    expect(uploadRes.status).toBe(201);
    expect(uploadRes.body.file).toBeDefined();

    const fileId = uploadRes.body.file._id;

    const listRes = await agent.get('/api/files/myfiles');
    expect(listRes.status).toBe(200);
    expect(listRes.body.count).toBe(1);
    expect(listRes.body.files[0]._id).toBe(fileId);

    const deleteRes = await agent.delete(`/api/files/${fileId}`);
    expect(deleteRes.status).toBe(200);

    const afterDelete = await agent.get('/api/files/myfiles');
    expect(afterDelete.body.count).toBe(0);
  });
});

describe('Folder management', () => {
  test('creates, renames, fetches, and deletes folder hierarchy', async () => {
    const { agent } = await createAgentAndRegister({
      username: 'FolderUser',
      email: `folder${Date.now()}@example.com`,
      password: 'Password123!',
    });

    const createRes = await agent
      .post('/api/folders/create')
      .send({ name: 'Docs' });

    expect(createRes.status).toBe(201);
    const folderId = createRes.body.folder._id;

    const renameRes = await agent
      .put(`/api/folders/rename/${folderId}`)
      .send({ newName: 'DocsRenamed' });

    expect(renameRes.status).toBe(200);
    expect(renameRes.body.folder.name).toBe('DocsRenamed');

    const rootRes = await agent.get('/api/folders');
    expect(rootRes.status).toBe(200);
    expect(rootRes.body.folders).toHaveLength(1);
    expect(rootRes.body.folders[0]._id).toBe(folderId);

    const deleteRes = await agent.delete(`/api/folders/${folderId}`);
    expect(deleteRes.status).toBe(200);

    const rootAfterDelete = await agent.get('/api/folders');
    expect(rootAfterDelete.status).toBe(200);
    expect(rootAfterDelete.body.folders).toHaveLength(0);
  });
});

