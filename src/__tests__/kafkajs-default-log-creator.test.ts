import { Kafka, logLevel } from 'kafkajs';

// Pins the kafkajs behavior the "nothing changes without the option" guarantee relies on:
// `logCreator: undefined` is the same as not passing it (destructuring default in kafkajs/src/index.js).
describe('kafkajs with logCreator: undefined', () => {
  function logOnce(options: { logCreator?: undefined }): string[] {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    // kafkajs reads KAFKAJS_LOG_LEVEL and it overrides the logLevel option, so isolate the test from the environment
    const previousLevel = process.env.KAFKAJS_LOG_LEVEL;
    delete process.env.KAFKAJS_LOG_LEVEL;
    try {
      const kafka = new Kafka({ brokers: ['kafka:9092'], logLevel: logLevel.ERROR, ...options });
      kafka.logger().error('some message', { detail: 1 });
      return errorSpy.mock.calls.map((call) => String(call[0]));
    } finally {
      if (previousLevel === undefined) {
        delete process.env.KAFKAJS_LOG_LEVEL;
      } else {
        process.env.KAFKAJS_LOG_LEVEL = previousLevel;
      }
      errorSpy.mockRestore();
    }
  }

  it('writes through the default console logger, same as omitting the key', () => {
    const omitted = logOnce({});
    const explicitUndefined = logOnce({ logCreator: undefined });

    expect(explicitUndefined).toHaveLength(1);
    const normalize = (lines: string[]): unknown[] => lines.map((line) => ({ ...JSON.parse(line), timestamp: undefined }));
    expect(normalize(explicitUndefined)).toEqual(normalize(omitted));
    expect(JSON.parse(explicitUndefined[0])).toMatchObject({ level: 'ERROR', logger: 'kafkajs', message: 'some message', detail: 1 });
  });
});
