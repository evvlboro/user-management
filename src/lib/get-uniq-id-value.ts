import { randomUUID } from 'node:crypto';

export function getUniqIdValue(): string {
  return randomUUID();
}
