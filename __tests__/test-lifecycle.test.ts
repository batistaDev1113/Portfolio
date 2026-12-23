/** @jest-environment node */

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  jest,
  test,
} from '@jest/globals';
import packageJson from '../package.json';

const originalRedisUrl = process.env.UPSTASH_REDIS_REST_URL;
const originalRedisToken = process.env.UPSTASH_REDIS_REST_TOKEN;

type RedisEnvKey = 'UPSTASH_REDIS_REST_URL' | 'UPSTASH_REDIS_REST_TOKEN';

function restoreRedisVariable(key: RedisEnvKey, value: string | undefined) {
  if (value === undefined) {
    delete process.env[key];
  } else {
    process.env[key] = value;
  }
}

beforeEach(() => {
  jest.resetModules();
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
});

const timers = new Set<NodeJS.Timeout>();

afterEach(() => {
  jest.restoreAllMocks();
  for (const timer of timers) clearTimeout(timer);
  timers.clear();
  restoreRedisVariable('UPSTASH_REDIS_REST_URL', originalRedisUrl);
  restoreRedisVariable('UPSTASH_REDIS_REST_TOKEN', originalRedisToken);
});

describe('development rate-limit cleanup', () => {
  test('unrefs its recurring timer and schedules it only once per window', async () => {
    const { checkRateLimit } =
      require('../lib/rate-limit') as typeof import('../lib/rate-limit');
    const unref = jest.fn<() => NodeJS.Timeout>();
    const nativeSetTimeout = global.setTimeout;
    jest
      .spyOn(global, 'setTimeout')
      .mockImplementation((...args: Parameters<typeof setTimeout>) => {
        const timer = nativeSetTimeout(...args);
        timer.unref = unref;
        timers.add(timer);
        return timer;
      });

    await checkRateLimit({ ip: 'test-rate-limit-timer', max: 10 });
    expect(timers.size).toBe(0);

    await checkRateLimit({ ip: 'test-rate-limit-timer', max: 10 });
    expect(unref).toHaveBeenCalledTimes(1);

    await checkRateLimit({ ip: 'test-rate-limit-timer', max: 10 });
    expect(unref).toHaveBeenCalledTimes(1);
    expect(timers.size).toBe(1);
  });
});

describe('test scripts', () => {
  test('runs once by default and exposes an explicit watch script', () => {
    expect(packageJson.scripts.test).toBe('jest');
    expect(packageJson.scripts['test:watch']).toBe('jest --watch');
  });

  test('restores or removes Redis credentials without stringifying undefined', () => {
    restoreRedisVariable('UPSTASH_REDIS_REST_URL', undefined);
    restoreRedisVariable('UPSTASH_REDIS_REST_TOKEN', undefined);
    expect(process.env.UPSTASH_REDIS_REST_URL).toBeUndefined();
    expect(process.env.UPSTASH_REDIS_REST_TOKEN).toBeUndefined();

    restoreRedisVariable('UPSTASH_REDIS_REST_URL', 'configured');
    expect(process.env.UPSTASH_REDIS_REST_URL).toBe('configured');
  });
});
