import { QueryClient } from '@tanstack/react-query';

export const initQueryClient = () => new QueryClient();

export const genQueryKey = (...args: unknown[]) => ['dmn-rule-editor', ...args];
