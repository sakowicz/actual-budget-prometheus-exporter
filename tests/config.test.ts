describe('config', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    jest.resetModules();
    process.env = { ...originalEnv };
    delete process.env.ACTUAL_SERVER_URL;
    delete process.env.ACTUAL_PASSWORD;
    delete process.env.ACTUAL_SESSION_TOKEN;
    delete process.env.ACTUAL_BUDGET_ID;
    delete process.env.ACTUAL_E2E_PASSWORD;
    delete process.env.ACTUAL_BUDGET_ID_1;
    delete process.env.ACTUAL_E2E_PASSWORD_1;
    delete process.env.ACTUAL_BUDGET_NAME_1;
    delete process.env.ACTUAL_SESSION_TOKEN_1;
    delete process.env.ACTUAL_BUDGET_ID_2;
    delete process.env.ACTUAL_E2E_PASSWORD_2;
    delete process.env.ACTUAL_BUDGET_NAME_2;
    delete process.env.ACTUAL_SESSION_TOKEN_2;
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it('reads global and per-budget session tokens', async () => {
    process.env.ACTUAL_SERVER_URL = 'http://actual:5006';
    process.env.ACTUAL_SESSION_TOKEN = ' actual_global ';
    process.env.ACTUAL_BUDGET_ID_1 = 'sync-1';
    process.env.ACTUAL_SESSION_TOKEN_1 = ' actual_first ';
    process.env.ACTUAL_BUDGET_ID_2 = 'sync-2';
    process.env.ACTUAL_SESSION_TOKEN_2 = '   ';

    const config = await import('../src/config');

    expect(config.sessionToken).toBe('actual_global');
    expect(config.budgets).toEqual([
      {
        budgetId: 'sync-1',
        e2ePassword: null,
        name: 'sync-1',
        sessionToken: 'actual_first',
      },
      {
        budgetId: 'sync-2',
        e2ePassword: null,
        name: 'sync-2',
        sessionToken: null,
      },
    ]);
  });

  it('uses global sessionToken for single-budget ACTUAL_BUDGET_ID config', async () => {
    process.env.ACTUAL_BUDGET_ID = 'sync-single';
    process.env.ACTUAL_SESSION_TOKEN = 'actual_single';

    const config = await import('../src/config');

    expect(config.budgets).toEqual([
      {
        budgetId: 'sync-single',
        e2ePassword: null,
        name: 'sync-single',
        sessionToken: 'actual_single',
      },
    ]);
  });
});
