const { after, before, beforeEach, describe, it } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { Duplex, PassThrough } = require('node:stream');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');

process.env.JWT_SECRET = 'test-only-jwt-secret-key-careertrack-2026';
process.env.CLIENT_URL = 'http://localhost:5173';

const User = require('../src/models/User');
const Application = require('../src/models/Application');
const app = require('../src/app');

let usersStore = [];
let applicationsStore = [];

const originalMethods = {
  userFindOne: User.findOne,
  userFindById: User.findById,
  userCreate: User.create,
  appFind: Application.find,
  appFindOne: Application.findOne,
  appCreate: Application.create,
  appFindOneAndUpdate: Application.findOneAndUpdate,
  appFindOneAndDelete: Application.findOneAndDelete,
};

function makeId() {
  return new mongoose.Types.ObjectId().toString();
}

function makeUserRecord({ _id = makeId(), name, email, passwordHash }) {
  return {
    _id,
    name,
    email,
    password: passwordHash,
    async comparePassword(candidate) {
      return bcrypt.compare(candidate, this.password);
    },
  };
}

function matchesSearch(item, orClauses) {
  if (!orClauses) return true;
  return orClauses.some((clause) =>
    Object.entries(clause).some(([key, regex]) => regex.test(item[key] || ''))
  );
}

function invokeApp(path, options = {}) {
  return new Promise((resolve, reject) => {
    const rawChunks = [];
    const inSocket = new Duplex({
      read() {},
      write(_chunk, _encoding, callback) {
        callback();
      },
    });
    inSocket.remoteAddress = '127.0.0.1';

    const outSocket = new Duplex({
      read() {},
      write(chunk, _encoding, callback) {
        rawChunks.push(Buffer.from(chunk));
        callback();
      },
    });
    outSocket.remoteAddress = '127.0.0.1';

    const bodyText = options.body || '';
    const req = new PassThrough();
    req.method = options.method || 'GET';
    req.url = `/api${path}`;
    req.httpVersion = '1.1';
    req.socket = inSocket;
    req.connection = inSocket;
    req.headers = {
      host: 'localhost:5001',
      'content-type': 'application/json',
      ...Object.fromEntries(
        Object.entries(options.headers || {}).map(([k, v]) => [k.toLowerCase(), v])
      ),
    };
    if (bodyText) {
      req.headers['content-length'] = String(Buffer.byteLength(bodyText));
    }
    req.end(bodyText);

    const res = new http.ServerResponse(req);
    res.assignSocket(outSocket);

    res.on('finish', () => {
      const rawResponse = Buffer.concat(rawChunks).toString('utf8');
      const headerEnd = rawResponse.indexOf('\r\n\r\n');
      const bodyStr = headerEnd === -1 ? rawResponse : rawResponse.slice(headerEnd + 4);
      let parsedBody = {};
      try {
        parsedBody = JSON.parse(bodyStr);
      } catch {
        parsedBody = { raw: bodyStr };
      }
      resolve({ status: res.statusCode, body: parsedBody });
    });

    res.on('error', reject);
    app(req, res);
  });
}

describe('CareerTrack API integration tests', () => {
  before(() => {
    User.findOne = (query) => {
      const found = usersStore.find((u) => u.email === query.email) || null;
      return {
        select() {
          return Promise.resolve(found);
        },
        then(resolve, reject) {
          return Promise.resolve(found).then(resolve, reject);
        },
      };
    };

    User.findById = (id) =>
      Promise.resolve(usersStore.find((u) => u._id === String(id)) || null);

    User.create = async ({ name, email, password }) => {
      const passwordHash = await bcrypt.hash(password, 4);
      const record = makeUserRecord({ name, email: email.toLowerCase(), passwordHash });
      usersStore.push(record);
      return record;
    };

    Application.find = (filter) => {
      let results = applicationsStore.filter((item) => {
        if (String(item.user) !== String(filter.user)) return false;
        if (filter.status && item.status !== filter.status) return false;
        if (filter.jobType && item.jobType !== filter.jobType) return false;
        if (filter.$or && !matchesSearch(item, filter.$or)) return false;
        return true;
      });

      return {
        sort(sortSpec) {
          if (sortSpec?.company === 1) {
            results = [...results].sort((a, b) => a.company.localeCompare(b.company));
          } else if (sortSpec?.appliedDate === 1) {
            results = [...results].sort(
              (a, b) => new Date(a.appliedDate) - new Date(b.appliedDate)
            );
          } else {
            results = [...results].sort(
              (a, b) => new Date(b.appliedDate) - new Date(a.appliedDate)
            );
          }
          return Promise.resolve(results);
        },
      };
    };

    Application.findOne = async (filter) =>
      applicationsStore.find(
        (item) =>
          String(item._id) === String(filter._id) &&
          String(item.user) === String(filter.user)
      ) || null;

    Application.create = async (data) => {
      const doc = new Application(data);
      await doc.validate();
      const plain = doc.toObject();
      plain._id = String(plain._id);
      plain.user = String(plain.user);
      plain.createdAt = new Date().toISOString();
      plain.updatedAt = plain.createdAt;
      applicationsStore.push(plain);
      return plain;
    };

    Application.findOneAndUpdate = async (filter, updates) => {
      const index = applicationsStore.findIndex(
        (item) =>
          String(item._id) === String(filter._id) &&
          String(item.user) === String(filter.user)
      );
      if (index === -1) return null;

      const merged = {
        ...applicationsStore[index],
        ...updates,
        updatedAt: new Date().toISOString(),
      };
      const doc = new Application(merged);
      await doc.validate();
      applicationsStore[index] = merged;
      return merged;
    };

    Application.findOneAndDelete = async (filter) => {
      const index = applicationsStore.findIndex(
        (item) =>
          String(item._id) === String(filter._id) &&
          String(item.user) === String(filter.user)
      );
      if (index === -1) return null;
      const [removed] = applicationsStore.splice(index, 1);
      return removed;
    };
  });

  after(() => {
    User.findOne = originalMethods.userFindOne;
    User.findById = originalMethods.userFindById;
    User.create = originalMethods.userCreate;
    Application.find = originalMethods.appFind;
    Application.findOne = originalMethods.appFindOne;
    Application.create = originalMethods.appCreate;
    Application.findOneAndUpdate = originalMethods.appFindOneAndUpdate;
    Application.findOneAndDelete = originalMethods.appFindOneAndDelete;
  });

  beforeEach(() => {
    usersStore = [];
    applicationsStore = [];
  });

  it('returns health status and 404 for unknown routes', async () => {
    const health = await invokeApp('/health');
    assert.equal(health.status, 200);
    assert.equal(health.body.success, true);

    const missing = await invokeApp('/does-not-exist');
    assert.equal(missing.status, 404);
    assert.equal(missing.body.success, false);
  });

  it('validates registration, normalizes email, prevents duplicates, and logs in', async () => {
    const invalidShortPass = await invokeApp('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name: 'Tushar', email: 'tushar@example.com', password: 'short' }),
    });
    assert.equal(invalidShortPass.status, 400);

    const invalidEmail = await invokeApp('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name: 'Tushar', email: 'not-an-email', password: 'Password123' }),
    });
    assert.equal(invalidEmail.status, 400);

    const created = await invokeApp('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: '  Tushar Dev  ',
        email: '  Tushar@Example.com ',
        password: 'Password123',
      }),
    });
    assert.equal(created.status, 201);
    assert.equal(created.body.success, true);
    assert.equal(created.body.user.email, 'tushar@example.com');
    assert.equal(created.body.user.name, 'Tushar Dev');
    assert.ok(created.body.token);
    assert.equal(created.body.user.password, undefined);

    const duplicate = await invokeApp('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Another',
        email: 'tushar@example.com',
        password: 'Password123',
      }),
    });
    assert.equal(duplicate.status, 409);

    const loggedIn = await invokeApp('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'TUSHAR@example.com', password: 'Password123' }),
    });
    assert.equal(loggedIn.status, 200);
    assert.ok(loggedIn.body.token);

    const wrongPass = await invokeApp('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'tushar@example.com', password: 'WrongPassword' }),
    });
    assert.equal(wrongPass.status, 401);

    const me = await invokeApp('/auth/me', {
      headers: { Authorization: `Bearer ${loggedIn.body.token}` },
    });
    assert.equal(me.status, 200);
    assert.equal(me.body.user.email, 'tushar@example.com');
  });

  it('rejects unauthenticated requests and enforces user-scoped CRUD and validation', async () => {
    const unauth = await invokeApp('/applications');
    assert.equal(unauth.status, 401);

    const userA = await invokeApp('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name: 'Alice', email: 'alice@example.com', password: 'Password123' }),
    });
    const userB = await invokeApp('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name: 'Bob', email: 'bob@example.com', password: 'Password123' }),
    });

    const tokenA = userA.body.token;
    const tokenB = userB.body.token;

    const badUrl = await invokeApp('/applications', {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({
        company: 'Acme',
        position: 'Engineer',
        jobUrl: 'javascript:alert(1)',
      }),
    });
    assert.equal(badUrl.status, 400);

    const created = await invokeApp('/applications', {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({
        company: 'Google',
        position: 'Frontend Engineer',
        location: 'Bengaluru',
        status: 'Interview',
        jobType: 'Full-time',
        interviewDate: '',
        jobUrl: 'https://careers.google.com/jobs/1',
        user: userB.body.user.id,
      }),
    });
    assert.equal(created.status, 201);
    assert.equal(String(created.body.application.user), String(userA.body.user.id));

    const appId = created.body.application._id;

    const listB = await invokeApp('/applications', {
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    assert.equal(listB.status, 200);
    assert.equal(listB.body.count, 0);

    const getB = await invokeApp(`/applications/${appId}`, {
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    assert.equal(getB.status, 404);

    const updateB = await invokeApp(`/applications/${appId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${tokenB}` },
      body: JSON.stringify({ status: 'Selected' }),
    });
    assert.equal(updateB.status, 404);

    const deleteB = await invokeApp(`/applications/${appId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    assert.equal(deleteB.status, 404);

    const badId = await invokeApp('/applications/not-a-valid-object-id', {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    assert.equal(badId.status, 400);

    const updatedA = await invokeApp(`/applications/${appId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({ status: 'Selected', notes: 'Offer received!' }),
    });
    assert.equal(updatedA.status, 200);
    assert.equal(updatedA.body.application.status, 'Selected');

    const deletedA = await invokeApp(`/applications/${appId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    assert.equal(deletedA.status, 200);
  });
});
