import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import helmet from 'helmet';
import { ValidationPipe } from '@nestjs/common/pipes';
import { LoggerService } from './core/logger/logger.service';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
  });
  app.useLogger(app.get(LoggerService));
  app.use(
    helmet({
      contentSecurityPolicy: false,
    }),
  );
  app.enableCors({
    origin: true,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  const publicUrl =
    process.env.RAILWAY_PUBLIC_DOMAIN != null
      ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}`
      : process.env.SWAGGER_SERVER_URL;

  const swaggerConfigBuilder = new DocumentBuilder()
    .setTitle('Motocaddy BE API')
    .setDescription(
      [
        'Backend for the Motocaddy device board and CRM.',
        '',
        '**Auth (CRM)**',
        '- `POST /auth/crm/login` — login for MANAGER / ADMIN (returns access + refresh tokens)',
        '- `POST /auth/login` — same login, legacy path for the CRM board',
        '- `POST /auth/crm/refresh` — get new access token from refresh token',
        '- `POST /auth/refresh` — same refresh, legacy path',
        '- `GET /auth/crm/me` — current user profile (Bearer token)',
        '- `GET /auth/me` — same profile, legacy path',
        '- `PATCH /auth/crm/reset-password` — change own password (Bearer token)',
        '- `POST /auth/crm/registration` — create MANAGER or ADMIN (**ADMIN only**)',
        '- `POST /auth/device/register` — register a customer and assign a whitelisted device',
        '- `POST /auth/device/login` — customer login with an assigned device',
        '- `POST /auth/device/unassign` — unassign a device (device secret key)',
        '- `POST /auth/device/syncwise` — after Syncwise registration, link a device to a customer when `id_device` matches a stored IMEI. One customer can own several devices',
        '',
        '**Admins** — requires ADMIN token',
        '- `GET /admins/all` — list CRM staff (MANAGER + ADMIN)',
        '- `PATCH /admins/:id` — update email, first name, last name, password, and/or role (`MANAGER` or `ADMIN`)',
        '- `DELETE /admins/:id` — delete another CRM account (not yourself, and not the last admin)',
        '',
        '**Customers (board)** — requires CRM token (MANAGER or ADMIN)',
        '- `GET /customers?page=1&limit=20` — paginated list with devices, phoneNumber and id_country',
        '- `GET /customers/search?q={term}` — search by email, iccid or imei; each customer includes phoneNumber and id_country',
        '',
        '**Devices**',
        '- `GET /devices` — list devices (CRM token)',
        '- `POST /devices` — open device registration',
        '- `GET /devices/models` — list device models',
        '- `PUT /devices/:imei` — append geo and update battery / firmware; response includes `messages` and `pendingMessages`',
        '- `GET /devices/:imei/stolen` — device poll for stolen lock',
        '- `PUT /devices/:imei/stolen` — set stolen flag (CRM token)',
        '- `GET /devices/:imei/battery-type` — device poll for pending battery type',
        '- `PATCH /devices/:imei/battery-type` — queue battery type 26 or 28 (CRM token)',
        '- `POST /devices/:imei/messages` — send any text to the handle (CRM token)',
        '- `GET /devices/:imei/messages/pending` — handle poll for texts not shown yet',
        '- `POST /devices/:imei/messages/:messageId/result` — handle reports the text was shown',
        '- `GET /devices/:imei/messages` — history with who sent it and when (CRM token); no token returns the pending queue',
        '- `DELETE /devices/:imei/messages/:messageId` — delete a message (**ADMIN only**)',
        '',
        'All successful responses are wrapped as `{ data: ... }`.',
        'Paginated customer list also returns `{ meta: { page, limit, total, totalPages } }`.',
      ].join('\n'),
    )
    .setVersion('1.0')
    .addBearerAuth()
    .addTag(
      'auth',
      'CRM login, device auth, and Syncwise device-to-user linking',
    )
    .addTag('admins', 'CRM staff management (admin only)')
    .addTag('customers', 'Board list, pagination and global search')
    .addTag(
      'devices',
      'Device telemetry, stolen lock, battery type, and handle messages',
    );

  if (publicUrl) {
    swaggerConfigBuilder.addServer(publicUrl, 'Production');
  }

  swaggerConfigBuilder.addServer('http://localhost:3001', 'Local');

  const swaggerConfig = swaggerConfigBuilder.build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
      tagsSorter: 'alpha',
      operationsSorter: 'alpha',
    },
  });

  const port = process.env.PORT ? parseInt(process.env.PORT) : 3001;
  const host = `0.0.0.0`;
  await app.listen(port, host);
}
bootstrap();
