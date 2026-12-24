import { ConfigService } from '@nestjs/config';

export function requiredSecret(config: ConfigService, key: string): string {
  const value = config.get<string>(key)?.trim();
  if (!value) {
    throw new Error(`${key} is required. Set it in the environment before starting Gelavu.`);
  }
  return value;
}
