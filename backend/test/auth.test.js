import assert from 'node:assert/strict';
import { test } from 'node:test';
import { io as connect } from 'socket.io-client';
import { base, call, CHROME, env, fieldsOf, login, SAFARI } from './helpers.js';

test('login validates input and rejects bad credentials', async () => {
  assert.deepEqual(fieldsOf(await call('POST', '/auth/login', { body: {} })), ['password', 'username']);
  const wrong = await call('POST', '/auth/login', { body: { username: 'usera', password: 'nope' } });
  assert.equal(wrong.status, 401);
  assert.equal(wrong.code, 'INVALID_CREDENTIALS');
  assert.equal((await call('GET', '/events')).status, 401);
});

test('logging in elsewhere ends the first session in real time, both ways', async () => {
  for (const [first, second, name] of [[SAFARI, CHROME, 'Chrome'], [CHROME, SAFARI, 'Safari']]) {
    const oldToken = await login('usera', first);
    const socket = connect(base, { auth: { token: oldToken }, forceNew: true });
    await new Promise((resolve, reject) => { socket.on('connect', resolve); socket.on('connect_error', reject); });
    await new Promise((resolve) => setTimeout(resolve, 100)); // let the socket join its room
    const ended = new Promise((resolve) => socket.on('session:ended', resolve));

    const newToken = await login('usera', second);
    const notice = await ended;
    socket.close();
    assert.equal(notice.code, 'SESSION_REPLACED');
    assert.equal(notice.replacedBy.browser, name);

    const rejected = await call('GET', '/auth/me', { token: oldToken });
    assert.equal(rejected.status, 401);
    assert.equal(rejected.code, 'SESSION_REPLACED');
    assert.equal((await call('GET', '/auth/me', { token: newToken })).status, 200);
  }
});

test('simultaneous logins leave exactly one session active', async () => {
  const tokens = await Promise.all(Array.from({ length: env.login.maxAttempts }, () => login('userb')));
  const statuses = await Promise.all(tokens.map(async (token) => (await call('GET', '/auth/me', { token })).status));
  assert.equal(statuses.filter((status) => status === 200).length, 1);
});

test('logout ends the session', async () => {
  const token = await login('userb');
  assert.equal((await call('POST', '/auth/logout', { token })).status, 200);
  assert.equal((await call('GET', '/auth/me', { token })).code, 'SESSION_ENDED');
});

test('repeated failed logins are rate limited per username', async () => {
  const attempt = (username) => call('POST', '/auth/login', { body: { username, password: 'nope' } });
  for (let i = 0; i < env.login.maxAttempts; i += 1) assert.equal((await attempt('guessme')).status, 401);
  const blocked = await attempt('GuessMe');
  assert.equal(blocked.status, 429);
  assert.ok(Number(blocked.headers.get('retry-after')) > 0);
  assert.equal((await attempt('someone-else')).status, 401);
});
