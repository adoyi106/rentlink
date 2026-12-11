import { ConfigService } from '@nestjs/config';
import * as dotenv from 'dotenv';

dotenv.config();

export const config : ConfigService = new ConfigService ();

export default () => ({
    appName: config.get<string>('APP_NAME'),
    port: config.get<number>('APP_PORT') || 3000,
    env: config.get<string>('APP_ENV') || "development",
    debug: config.get<string>('APP_DEBUG') === 'true',
    database_url: config.get<string>('DATABASE_URL'),
    jwt: {
    secret: config.get<string>('JWT_SECRET') || "dev-secret-change-me",
    expiresInMinutes: config.get<number>('JWT_EXPIRES_IN_MINUTES') || 15,
    refreshSecret: config.get<string>('JWT_REFRESH_SECRET') || "Refresh",
    refreshExpiresInMinutes: config.get<number>('JWT_REFRESH_EXPIRES_IN_MINUTES') || 10080,
    issuer: config.get<string>('JWT_ISSUER') || 'rentlink',
    audience: config.get<string>('JWT_AUDIENCE') || 'rentlink-client',
  },
   mail: {
    host: config.get<string>("MAIL_HOST"),
    port: config.get<number>("MAIL_PORT"),
    user: config.get<string>("MAIL_USER"),
    pass: config.get<string>("MAIL_PASS"),
    from: config.get<string>("MAIL_FROM"),
  },
  app:{
    support: config.get<string>("APP_support")
  },
  corsOrigin: config.get<string>('CORS_ORIGIN'),
  redis: {
          host: new URL(config.get<string>('REDIS_URL') || 'redis://localhost:6380').hostname,
      port: Number(new URL(config.get<string>('REDIS_URL') || 'redis://localhost:6380').port),
  },
  kyc: {
    encryptionKey: config.get<string>('KYC_ENCRYPTION_KEY'),
  },
  dojah:
  {
appId: config.get<string>("DOJAH_APP_ID"),
secretkey: config.get<string>('DOJAH_SECRET_KEY'),
baseurl: config.get<string>('DOJAH_BASE_URL')
  },
  resend: {
  apiKey: config.get<string>('RESEND_API_KEY'),
  fromEmail: config.get<string>('RESEND_FROM_EMAIL'),
  senderName: config.get<string>("RESEND_SENDER_NAME")
},
  geocoding: {
    google: {
      apiKey: config.get<string>('GOOGLE_GEOCODING_API_KEY'),
    },
    mapbox: {
      accessToken: config.get<string>('MAPBOX_ACCESS_TOKEN'),
    },
    nominatim: {
      baseUrl: config.get<string>('NOMINATIM_BASE_URL') || 'https://nominatim.openstreetmap.org',
      userAgent: config.get<string>('NOMINATIM_USER_AGENT') || 'RentLink/1.0',
    },
  },

})