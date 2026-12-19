import { ulid } from 'ulid';

/** ULID: sortable and safe to create offline. */
export type Id = string;

export const newId = (): Id => ulid();
