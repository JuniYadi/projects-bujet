// Bun test environment types
declare module 'bun:test' {
  export const describe: (name: string, fn: () => void) => void;
  export const it: (name: string, fn: () => void | Promise<void>) => void;
  export const expect: typeof import('bun').Expect;
  export const mock: {
    module: (specifier: string, factory: () => Record<string, unknown>) => void;
  };
}

// react-native-get-random-values types
declare module 'react-native-get-random-values' {
  export function getRandomValues<T extends ArrayBufferView | null>(array: T): T;
  export function randomBytes(size: number): Uint8Array;
}
