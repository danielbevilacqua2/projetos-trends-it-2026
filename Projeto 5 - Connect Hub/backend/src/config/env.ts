export interface AppConfig {
  nodeEnv: string;
  port: number;
  dbPath: string;
  jwtSecret: string;
  jwtExpiresIn: string;
  corsOrigins: string[];
}

const DEV_FALLBACK_SECRET = 'connect-hub-dev-only-secret-change-in-production';

export function loadEnv(source: Record<string, string | undefined> = process.env): AppConfig {
  const nodeEnv = (source.NODE_ENV || 'development').trim();
  const portRaw = source.PORT || '3001';
  const port = Number(portRaw);

  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new Error(`Configuração inválida: PORT "${portRaw}" deve ser um inteiro entre 1 e 65535.`);
  }

  const dbPath = (source.DB_PATH || './data/connect-hub.db').trim();
  const rawSecret = (source.JWT_SECRET || '').trim();

  if (nodeEnv === 'production') {
    if (!rawSecret || rawSecret.length < 16 || rawSecret === DEV_FALLBACK_SECRET) {
      throw new Error(
        'Configuração insegura: JWT_SECRET é obrigatório em produção e deve ter no mínimo 16 caracteres.'
      );
    }
  }

  const jwtSecret = rawSecret || DEV_FALLBACK_SECRET;
  const jwtExpiresIn = (source.JWT_EXPIRES_IN || '24h').trim();
  const corsRaw = (source.CORS_ORIGIN || 'http://localhost:5173').trim();
  const corsOrigins = corsRaw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  return {
    nodeEnv,
    port,
    dbPath,
    jwtSecret,
    jwtExpiresIn,
    corsOrigins,
  };
}
