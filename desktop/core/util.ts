/* eslint-disable @typescript-eslint/no-var-requires */
/* eslint-disable @typescript-eslint/prefer-for-of */

import EventEmitter from 'events';
import { existsSync, readFileSync } from 'fs';
import mimeTypes from 'mime-types';
import { join } from 'path';
import { app } from 'electron';
import { AppElectronConfig, ElectronConfig } from './definitions';

class ElectronEmitter extends EventEmitter {}
export const ElectronEventEmitter = new ElectronEmitter();

let config: ElectronConfig = {};

// Encodes a file to a base64 data URL
export async function encodeFromFile(filePath: string): Promise<string> {
  if (!filePath) throw new Error('filePath is required.');

  const mediaType = mimeTypes.lookup(filePath);
  if (!mediaType || typeof mediaType !== 'string') {
    throw new Error('Media type unrecognized or invalid.');
  }

  const fileData = readFileSync(filePath);
  const dataBase64 = Buffer.from(fileData).toString('base64');
  return `data:${mediaType};base64,${dataBase64}`;
}

// Utility function to check if a value is an object
const isObject = (value: unknown): value is Record<string, unknown> => {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
};

// Utility function to check if a value is an array
const isArray = (value: unknown): value is unknown[] => {
  return Array.isArray(value);
};

// Merges multiple objects deeply into a target object
export function deepMerge(target: Record<string, any>, sources: any[] = []): Record<string, any> {
  const cloneValue = (value: unknown): any => {
    if (isObject(value)) return quickCloneObject(value);
    if (isArray(value)) return quickCloneArray(value);
    return value;
  };

  const quickCloneArray = (input: unknown[]): unknown[] => input.map(cloneValue);

  const quickCloneObject = (input: Record<string, unknown>): Record<string, unknown> => {
    const output: Record<string, unknown> = {};
    for (const key in input) {
      if (Object.prototype.hasOwnProperty.call(input, key)) {
        output[key] = cloneValue(input[key]);
      }
    }
    return output;
  };

  const output: Record<string, any> = target || {};
  for (const source of sources) {
    if (!isObject(source)) continue; // Skip non-object sources
    for (const [key, value] of Object.entries(source)) {
      const valueType = typeof value;

      if (valueType === 'object' && isObject(value)) {
        output[key] = deepMerge(output[key] || {}, [quickCloneObject(value)]);
      } else if (isArray(value)) {
        output[key] = quickCloneArray(value);
      } else {
        output[key] = value;
      }
    }
  }
  return output;
}

// Picks specific keys from an object
export function pick<T>(object: Record<string, T>, keys: string[]): Record<string, T> {
  return Object.fromEntries(Object.entries(object).filter(([key]) => keys.includes(key)));
}

// Creates a deep clone of an object
export function deepClone<T>(object: Record<string, T>): Record<string, T> {
  if (globalThis?.structuredClone) {
    return globalThis.structuredClone(object);
  }
  return JSON.parse(JSON.stringify(object));
}

// Reads and merges app configuration from a JSON file
export function getAppElectronConfig(): AppElectronConfig {
  let capFileConfig: any = {};
  if (existsSync(join(app.getAppPath(), 'app.config.js'))) {
    capFileConfig = require(join(app.getAppPath(), 'app.config.js')).default;
  } else {
    capFileConfig = JSON.parse(
      readFileSync(join(app.getAppPath(), 'app.config.json')).toString(),
    );
  }
  if (capFileConfig.electron) config = deepMerge(config, [capFileConfig]);
  return deepClone(config as Record<string, any>) as AppElectronConfig;
}

export const CapElectronEventEmitter = new ElectronEmitter();
