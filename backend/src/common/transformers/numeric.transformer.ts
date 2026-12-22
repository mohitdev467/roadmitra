import { ValueTransformer } from 'typeorm';

/** PostgreSQL returns NUMERIC as string; convert to JS number. */
export const numericTransformer: ValueTransformer = {
  to: (value?: number | null) => value,
  from: (value?: string | null) => (value === null || value === undefined ? value : parseFloat(value)),
};
