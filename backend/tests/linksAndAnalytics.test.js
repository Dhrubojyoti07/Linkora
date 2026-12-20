const request = require('supertest');
const app = require('../src/app');

describe('Links CRUD, Ownership, Redirects, Click Tracking & Analytics', () => {
  async function signupAgent(email, name = 'Tester') {
    const agent = request.agent(app);
    const csrfRes = await agent.get('/api/auth/csrf').expect(200);
    const res = await agent
      .post('/api/auth/signup')
      .set('X-CSRF-Token', csrfRes.body.csrfToken)
      .send({ name, email, password: 'Password123' })
      .expect(201);
    return { agent, csrfToken: res.body.csrfToken, user: res.body.user };
  }

  test('creates, lists, edits, and deletes links while enforcing ownership', async () => {
    const userA = await signupAgent('alice@linkora.io', 'Alice');
    const userB = await signupAgent('bob@linkora.io', 'Bob');

    // Rejects unsafe URL
    await userA.agent
      .post('/api/links')
      .set('X-CSRF-Token', userA.csrfToken)
      .send({ originalUrl: 'javascript:alert(1)' })
      .expect(400);

    // Creates link with custom alias
    const createRes = await userA.agent
      .post('/api/links')
      .set('X-CSRF-Token', userA.csrfToken)
      .send({
        originalUrl: 'https://vercel.com/docs',
        customAlias: 'vercel-docs',
        title: 'Vercel Docs',
      })
      .expect(201);

    const linkId = createRes.body.link.id;
    expect(createRes.body.link.shortCode).toBe('vercel-docs');

    // Duplicate alias fails with 409
    await userB.agent
      .post('/api/links')
      .set('X-CSRF-Token', userB.csrfToken)
      .send({
        originalUrl: 'https://example.com',
        customAlias: 'vercel-docs',
      })
      .expect(409);

    // Ownership isolation: User B cannot view, edit, or delete User A's link
    await userB.agent.get(`/api/links/${linkId}`).expect(403);
    await userB.agent
      .patch(`/api/links/${linkId}`)
      .set('X-CSRF-Token', userB.csrfToken)
      .send({ title: 'Hacked' })
      .expect(403);
    await userB.agent
      .delete(`/api/links/${linkId}`)
      .set('X-CSRF-Token', userB.csrfToken)
      .expect(403);

    // User A edits and lists
    const editRes = await userA.agent
      .patch(`/api/links/${linkId}`)
      .set('X-CSRF-Token', userA.csrfToken)
      .send({ title: 'Vercel Official Docs', status: 'active' })
      .expect(200);
    expect(editRes.body.link.title).toBe('Vercel Official Docs');

    const listRes = await userA.agent.get('/api/links?search=Vercel').expect(200);
    expect(listRes.body.items.length).toBe(1);

    // User A deletes
    await userA.agent
      .delete(`/api/links/${linkId}`)
      .set('X-CSRF-Token', userA.csrfToken)
      .expect(200);
  });

  test('redirects, tracks click events, unlocks password links, and aggregates user-scoped analytics', async () => {
    const userA = await signupAgent('analytics@linkora.io', 'Analytics Owner');
    const userB = await signupAgent('other@linkora.io', 'Other Owner');

    // Create public link
    const publicLink = await userA.agent
      .post('/api/links')
      .set('X-CSRF-Token', userA.csrfToken)
      .send({
        originalUrl: 'https://nodejs.org/en',
        customAlias: 'node-home',
        title: 'Node.js',
      })
      .expect(201);

    // Trigger redirect with realistic headers
    const redirectRes = await request(app)
      .get('/node-home')
      .set('User-Agent', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/124.0.0.0 Safari/537.36')
      .set('Referer', 'https://news.ycombinator.com/item?id=1')
      .set('CF-IPCountry', 'US')
      .expect(302);
    expect(redirectRes.headers.location).toBe('https://nodejs.org/en');

    // Create password-protected link
    await userA.agent
      .post('/api/links')
      .set('X-CSRF-Token', userA.csrfToken)
      .send({
        originalUrl: 'https://mongodb.com/atlas',
        customAlias: 'atlas-secret',
        password: 'MySecret99',
      })
      .expect(201);

    // Direct JSON request to protected link indicates password required without leaking URL
    const protectedCheck = await request(app)
      .get('/atlas-secret')
      .set('Accept', 'application/json')
      .expect(401);
    expect(protectedCheck.body.code).toBe('PASSWORD_REQUIRED');

    // Unlock protected link via public API
    const publicAgent = request.agent(app);
    const csrf = (await publicAgent.get('/api/auth/csrf').expect(200)).body.csrfToken;

    await publicAgent
      .post('/api/public/links/atlas-secret/unlock')
      .set('X-CSRF-Token', csrf)
      .send({ password: 'WrongPassword' })
      .expect(401);

    const unlockRes = await publicAgent
      .post('/api/public/links/atlas-secret/unlock')
      .set('X-CSRF-Token', csrf)
      .set('User-Agent', 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)')
      .set('CF-IPCountry', 'GB')
      .send({ password: 'MySecret99' })
      .expect(200);
    expect(unlockRes.body.redirectUrl).toBe('https://mongodb.com/atlas');

    // Analytics for userA reflect both clicks
    const analyticsA = await userA.agent.get('/api/analytics/overview?range=7d').expect(200);
    expect(analyticsA.body.analytics.summary.totalClicks).toBe(2);
    expect(analyticsA.body.analytics.summary.activeLinks).toBe(2);
    expect(analyticsA.body.analytics.topCountries.length).toBeGreaterThanOrEqual(2);
    expect(analyticsA.body.analytics.trafficSources.some((s) => s.source === 'news.ycombinator.com')).toBe(true);
    expect(analyticsA.body.analytics.deviceAnalytics.some((d) => d.device === 'Desktop')).toBe(true);

    // Analytics for userB remain completely isolated (0 clicks)
    const analyticsB = await userB.agent.get('/api/analytics/overview?range=7d').expect(200);
    expect(analyticsB.body.analytics.summary.totalClicks).toBe(0);
    expect(analyticsB.body.analytics.summary.activeLinks).toBe(0);

    // Health check reports genuine linkora DB connection
    const healthRes = await request(app).get('/health').expect(200);
    expect(healthRes.body.status).toBe('ok');
    expect(healthRes.body.database).toBe('linkora');
    expect(healthRes.body.dbConnected).toBe(true);

    // Suppress unused variable lint
    expect(publicLink.body.link.id).toBeDefined();
  });
});
