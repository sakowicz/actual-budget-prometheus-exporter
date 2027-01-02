import ActualApiService from '../src/actual-api-service';
import { Budget } from '../src/types';

describe('ActualApiService', () => {
  const createMocks = () => {
    const actualApiClient = {
      init: jest.fn().mockResolvedValue(undefined),
      shutdown: jest.fn().mockResolvedValue(undefined),
      downloadBudget: jest.fn().mockResolvedValue(undefined),
      getCategories: jest.fn().mockResolvedValue([]),
      getAccounts: jest.fn().mockResolvedValue([]),
      getAccountBalance: jest.fn().mockResolvedValue(0),
      getTransactions: jest.fn().mockResolvedValue([]),
      getBudgetMonth: jest.fn().mockResolvedValue({ categoryGroups: [] }),
    };
    const fsMock = {
      existsSync: jest.fn().mockReturnValue(true),
      mkdirSync: jest.fn(),
    } as unknown as typeof import('fs');

    return { actualApiClient, fsMock };
  };

  it('initializes with password when no session token is provided', async () => {
    const { actualApiClient, fsMock } = createMocks();
    const service = new ActualApiService(
      actualApiClient,
      fsMock,
      '/tmp/test',
      'http://actual:5006',
      'secret-password',
    );
    const budget: Budget = { budgetId: 'sync-1', e2ePassword: null, name: 'main' };

    await service.initializeApi(budget);

    expect(actualApiClient.init).toHaveBeenCalledWith({
      dataDir: '/tmp/test',
      serverURL: 'http://actual:5006',
      password: 'secret-password',
    });
    expect(actualApiClient.downloadBudget).toHaveBeenCalledWith('sync-1');
  });

  it('prefers global sessionToken over password', async () => {
    const { actualApiClient, fsMock } = createMocks();
    const service = new ActualApiService(
      actualApiClient,
      fsMock,
      '/tmp/test',
      'http://actual:5006',
      'secret-password',
      'actual_global_token',
    );
    const budget: Budget = { budgetId: 'sync-1', e2ePassword: null, name: 'main' };

    await service.initializeApi(budget);

    expect(actualApiClient.init).toHaveBeenCalledWith({
      dataDir: '/tmp/test',
      serverURL: 'http://actual:5006',
      sessionToken: 'actual_global_token',
    });
  });

  it('prefers per-budget sessionToken over global sessionToken and password', async () => {
    const { actualApiClient, fsMock } = createMocks();
    const service = new ActualApiService(
      actualApiClient,
      fsMock,
      '/tmp/test',
      'http://actual:5006',
      'secret-password',
      'actual_global_token',
    );
    const budget: Budget = {
      budgetId: 'sync-2',
      e2ePassword: 'e2e-secret',
      name: 'secondary',
      sessionToken: 'actual_budget_token',
    };

    await service.initializeApi(budget);

    expect(actualApiClient.init).toHaveBeenCalledWith({
      dataDir: '/tmp/test',
      serverURL: 'http://actual:5006',
      sessionToken: 'actual_budget_token',
    });
    expect(actualApiClient.downloadBudget).toHaveBeenCalledWith('sync-2', {
      password: 'e2e-secret',
    });
  });

  it('falls back to password when sessionToken is blank', async () => {
    const { actualApiClient, fsMock } = createMocks();
    const service = new ActualApiService(
      actualApiClient,
      fsMock,
      '/tmp/test',
      'http://actual:5006',
      'secret-password',
      '   ',
    );
    const budget: Budget = {
      budgetId: 'sync-1',
      e2ePassword: null,
      name: 'main',
      sessionToken: '  ',
    };

    await service.initializeApi(budget);

    expect(actualApiClient.init).toHaveBeenCalledWith({
      dataDir: '/tmp/test',
      serverURL: 'http://actual:5006',
      password: 'secret-password',
    });
  });
});
