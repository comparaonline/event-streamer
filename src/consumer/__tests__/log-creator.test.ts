import { logCreator, logLevel } from 'kafkajs';
import { ConsumerRouter } from '..';
import { setConfig } from '../../config';

const fakeConsumer = {
  connect: jest.fn().mockResolvedValue(undefined),
  subscribe: jest.fn().mockResolvedValue(undefined),
  run: jest.fn().mockResolvedValue(undefined)
};
const kafkaConstructor = jest.fn();

jest.mock('kafkajs', () => ({
  ...jest.requireActual('kafkajs'),
  Kafka: function Kafka(options: unknown): Record<string, () => unknown> {
    kafkaConstructor(options);
    return { consumer: (): unknown => fakeConsumer };
  }
}));

async function startConsumer(kafkaJSLogCreator?: logCreator): Promise<void> {
  setConfig({ host: 'kafka:9092', consumer: { groupId: 'my-group-id' }, kafkaJSLogCreator });
  const router = new ConsumerRouter();
  router.add('some-topic', jest.fn());
  await router.start();
}

describe('consumer kafkaJSLogCreator', () => {
  beforeEach(() => {
    kafkaConstructor.mockClear();
  });

  it('hands the log creator to the kafkajs client', async () => {
    const creator: logCreator = () => () => undefined;

    await startConsumer(creator);

    expect(kafkaConstructor).toHaveBeenCalledTimes(1);
    // toBe: toHaveBeenCalledWith treats an undefined key as absent, so it would not tell
    expect(kafkaConstructor.mock.calls[0][0].logCreator).toBe(creator);
    expect(kafkaConstructor.mock.calls[0][0].logLevel).toBe(logLevel.NOTHING);
  });

  it('creates the client as before when no log creator is configured', async () => {
    await startConsumer();

    expect(kafkaConstructor).toHaveBeenCalledTimes(1);
    expect(kafkaConstructor.mock.calls[0][0]).toEqual({ brokers: ['kafka:9092'], logLevel: logLevel.NOTHING });
    expect(kafkaConstructor.mock.calls[0][0].logCreator).toBeUndefined();
  });
});
