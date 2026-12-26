export function log(level: 'INFO' | 'WARNING' | 'ERROR', message: string): void {
  process.stderr.write(`${new Date().toISOString()} ${level} ${message}\n`);
}
