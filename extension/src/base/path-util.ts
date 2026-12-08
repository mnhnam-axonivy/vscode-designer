import path from 'path';

/** Whether two paths name the same file or directory; on Windows regardless of case, as its file system. */
export const isSamePath = (first: string, second: string) => {
  const [one, other] = [path.resolve(first), path.resolve(second)];
  return process.platform === 'win32' ? one.toLowerCase() === other.toLowerCase() : one === other;
};
