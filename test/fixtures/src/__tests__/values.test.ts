class Logger {
  info() {}
}

const logger = {} as Logger;
export const mocked = logger.info;
