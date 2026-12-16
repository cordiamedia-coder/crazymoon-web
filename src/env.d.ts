/// <reference types="astro/client" />

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    __seek?: (t: number) => void;
    __duration?: number;
    __ready?: boolean;
    __error?: string;
  }
}

export {};
