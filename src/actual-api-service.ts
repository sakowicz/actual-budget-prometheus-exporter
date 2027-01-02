import { APIAccountEntity, APICategoryEntity, APICategoryGroupEntity } from '@actual-app/core/server/api-models';
import { TransactionEntity } from '@actual-app/core/types/models';
import { ActualApiServiceI, Budget, BudgetMonth } from './types';

type ActualApiInitConfig =
  | { dataDir: string; serverURL: string; password: string }
  | { dataDir: string; serverURL: string; sessionToken: string };

interface ActualApiClient {
  init(config: ActualApiInitConfig): Promise<unknown>;
  shutdown(): Promise<void>;
  downloadBudget(syncId: string, opts?: { password?: string }): Promise<unknown>;
  getCategories(): Promise<unknown>;
  getAccounts(): Promise<unknown>;
  getAccountBalance(id: string): Promise<unknown>;
  getTransactions(accountId: string, startDate: string, endDate: string): Promise<unknown>;
  getBudgetMonth(month: string): Promise<unknown>;
}

class ActualApiService implements ActualApiServiceI {
  private actualApiClient: ActualApiClient;

  private fs: typeof import('fs');

  private readonly dataDir: string;

  private readonly serverURL: string;

  private readonly password: string;

  private readonly sessionToken: string;

  constructor(
    actualApiClient: ActualApiClient,
    fs: typeof import('fs'),
    dataDir: string,
    serverURL: string,
    password: string,
    sessionToken = '',
  ) {
    this.actualApiClient = actualApiClient;
    this.fs = fs;
    this.dataDir = dataDir;
    this.serverURL = serverURL;
    this.password = password;
    this.sessionToken = sessionToken;
  }

  public async initializeApi(budget: Budget): Promise<void> {
    if (!this.fs.existsSync(this.dataDir)) {
      this.fs.mkdirSync(this.dataDir);
    }

    const budgetToken = budget.sessionToken?.trim() ?? '';
    const fallbackToken = this.sessionToken.trim();
    const resolvedToken = budgetToken.length > 0 ? budgetToken : fallbackToken;

    if (resolvedToken.length > 0) {
      await this.actualApiClient.init({
        dataDir: this.dataDir,
        serverURL: this.serverURL,
        sessionToken: resolvedToken,
      });
    } else {
      await this.actualApiClient.init({
        dataDir: this.dataDir,
        serverURL: this.serverURL,
        password: this.password,
      });
    }

    try {
      if (budget.e2ePassword) {
        await this.actualApiClient.downloadBudget(budget.budgetId, {
          password: budget.e2ePassword,
        });
      } else {
        await this.actualApiClient.downloadBudget(budget.budgetId);
      }
      console.log('Budget downloaded');
    } catch (error: unknown) {
      if (error instanceof Error) {
        console.error('Failed to download budget:', error.message);
      } else {
        console.error('Failed to download budget:', error);
      }
      throw new Error('Budget download failed');
    }
  }

  public async shutdownApi() {
    await this.actualApiClient.shutdown();
  }

  public async getCategories(): Promise<(APICategoryEntity | APICategoryGroupEntity)[]> {
    return this.actualApiClient.getCategories() as Promise<
      (APICategoryEntity | APICategoryGroupEntity)[]
    >;
  }

  public async getAccounts(): Promise<APIAccountEntity[]> {
    return this.actualApiClient.getAccounts() as Promise<APIAccountEntity[]>;
  }

  public async getAccountBalance(id: string): Promise<number> {
    return this.actualApiClient.getAccountBalance(id) as Promise<number>;
  }

  public async getBudgetMonth(month: string): Promise<BudgetMonth> {
    return this.actualApiClient.getBudgetMonth(month) as Promise<BudgetMonth>;
  }

  public async getTransactions(): Promise<TransactionEntity[]> {
    let transactions: TransactionEntity[] = [];
    const accounts = await this.getAccounts();
    // eslint-disable-next-line no-restricted-syntax
    for (const account of accounts) {
      transactions = transactions.concat(
        await this.actualApiClient.getTransactions(account.id, '1990-01-01', '2030-01-01') as TransactionEntity[],
      );
    }
    return transactions;
  }
}

export default ActualApiService;
