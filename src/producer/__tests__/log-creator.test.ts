import { logCreator, logLevel } from 'kafkajs';
import { closeAll, createProducer } from '..';
import { setConfig } from '../../config';

const fakeProducer = {
  connect: jest.fn().mockResolvedValue(undefined),
  disconnect: jest.fn().mockResolvedValue(undefined)
};
const kafkaConstructor = jest.fn();

jest.mock('kafkajs', () => ({
  ...jest.requireActual('kafkajs'),
  Kafka: function Kafka(options: unknown): Record<string, () => unknown> {
    kafkaConstructor(options);
    return { producer: (): unknown => fakeProducer };
  }
}));

describe('producer kafkaJSLogCreator', () => {
  beforeEach(() => {
    kafkaConstructor.mockClear();
  });

  afterEach(() => {
    closeAll();
  });

  it('hands the log creator to the kafkajs client', async () => {
    const creator: logCreator = () => () => undefined;
    setConfig({ host: 'kafka:9092', kafkaJSLogCreator: creator });

    await createProducer('kafka:9092');

    expect(kafkaConstructor).toHaveBeenCalledTimes(1);
    expect(kafkaConstructor.mock.calls[0][0].logCreator).toBe(creator);
    expect(kafkaConstructor.mock.calls[0][0].logLevel).toBe(logLevel.NOTHING);
  });

  it('creates the client as before when no log creator is configured', async () => {
    setConfig({ host: 'kafka:9092' });

    await createProducer('kafka:9092');

    expect(kafkaConstructor).toHaveBeenCalledTimes(1);
    expect(kafkaConstructor.mock.calls[0][0]).toEqual({
      brokers: ['kafka:9092'],
      retry: undefined,
      logLevel: logLevel.NOTHING
    });
    expect(kafkaConstructor.mock.calls[0][0].logCreator).toBeUndefined();
  });
});
