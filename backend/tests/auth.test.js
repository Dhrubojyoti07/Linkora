const request = require('supertest');
const app = require('../src/app');

describe('Authentication, Cookies, CSRF, Rotation & Sessions', () => {
  const validUser = {
    name: 'Alex Morgan',
    email: 'alex@linkora.io',
    password: 'Password123',
  };

  async function getCsrf(agent) {
    const res = await agent.get('/api/auth/csrf').expect(200);
    return res.body.csrfToken;
  }

  test('blocks state-changing requests without a valid CSRF token', async () => {
    const agent = request.agent(app);
    const res = await agent.post('/api/auth/signup').send(validUser).expect(403);
    expect(res.body.code).toBe('CSRF_VALIDATION_FAILED');
  });

  test('signs up, sets HttpOnly cookies, accesses /me, and updates profile', async () => {
    const agent = request.agent(app);
    const csrf = await getCsrf(agent);

    const signupRes = await agent
      .post('/api/auth/signup')
      .set('X-CSRF-Token', csrf)
      .send(validUser)
      .expect(201);

    expect(signupRes.body.user.email).toBe(validUser.email);
    expect(signupRes.body.user.passwordHash).toBeUndefined();

    const cookies = signupRes.headers['set-cookie'];
    expect(cookies.some((c) => c.startsWith('linkora_access=') && c.includes('HttpOnly'))).toBe(true);
    expect(cookies.some((c) => c.startsWith('linkora_refresh=') && c.includes('HttpOnly'))).toBe(true);

    const meRes = await agent.get('/api/auth/me').expect(200);
    expect(meRes.body.user.name).toBe(validUser.name);

    const updateRes = await agent
      .patch('/api/auth/profile')
      .set('X-CSRF-Token', signupRes.body.csrfToken)
      .send({ name: 'Alex Updated' })
      .expect(200);
    expect(updateRes.body.user.name).toBe('Alex Updated');
  });

  test('rotates refresh token and revokes family on refresh token reuse', async () => {
    const agent = request.agent(app);
    const csrf = await getCsrf(agent);

    const signupRes = await agent
      .post('/api/auth/signup')
      .set('X-CSRF-Token', csrf)
      .send(validUser)
      .expect(201);

    const initialCookies = signupRes.headers['set-cookie'];
    const initialRefreshCookie = initialCookies.find((c) => c.startsWith('linkora_refresh='));
    const csrfSidCookie = initialCookies.find((c) => c.startsWith('linkora_csrf_sid=')) ||
      agent.jar.getCookie('linkora_csrf_sid', { domain: '127.0.0.1', path: '/' });

    // First refresh succeeds and rotates token
    const refreshRes = await agent
      .post('/api/auth/refresh')
      .set('X-CSRF-Token', signupRes.body.csrfToken)
      .expect(200);
    expect(refreshRes.body.user.email).toBe(validUser.email);

    // Replay the old refresh cookie using a raw request
    const replayRes = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', [initialRefreshCookie, csrfSidCookie ? csrfSidCookie.toString() : ''].filter(Boolean))
      .set('X-CSRF-Token', refreshRes.body.csrfToken)
      .expect(401);
    expect(replayRes.body.code).toBe('REFRESH_TOKEN_REUSED');

    // Subsequent refresh on the compromised family must also fail
    await agent
      .post('/api/auth/refresh')
      .set('X-CSRF-Token', refreshRes.body.csrfToken)
      .expect(401);
  });

  test('lists active sessions and allows revoking another session', async () => {
    const agent1 = request.agent(app);
    const csrf1 = await getCsrf(agent1);
    const signupRes = await agent1
      .post('/api/auth/signup')
      .set('X-CSRF-Token', csrf1)
      .send(validUser)
      .expect(201);

    const agent2 = request.agent(app);
    const csrf2 = await getCsrf(agent2);
    await agent2
      .post('/api/auth/login')
      .set('X-CSRF-Token', csrf2)
      .send({ email: validUser.email, password: validUser.password })
      .expect(200);

    const sessionsRes = await agent1.get('/api/auth/sessions').expect(200);
    expect(sessionsRes.body.sessions.length).toBe(2);

    const otherSession = sessionsRes.body.sessions.find((s) => !s.isCurrent);
    expect(otherSession).toBeDefined();

    await agent1
      .delete(`/api/auth/sessions/${otherSession.id}`)
      .set('X-CSRF-Token', signupRes.body.csrfToken)
      .expect(200);

    const afterRevoke = await agent1.get('/api/auth/sessions').expect(200);
    expect(afterRevoke.body.sessions.length).toBe(1);
  });
});
