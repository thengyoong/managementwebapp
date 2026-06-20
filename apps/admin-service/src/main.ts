import { NestFactory } from '@nestjs/core'
import { ValidationPipe, VersioningType } from '@nestjs/common'
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger'
import helmet from 'helmet'
import { AppModule } from './app.module'

async function bootstrap() {
  const app = await NestFactory.create(AppModule)
  app.use(helmet())
  app.enableCors({ origin: process.env.CORS_ORIGINS?.split(',') ?? ['http://localhost:3000'], credentials: true })
  app.setGlobalPrefix('api')
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' })
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }))

  const doc = SwaggerModule.createDocument(app, new DocumentBuilder()
    .setTitle('FnB Platform — Admin Service')
    .setDescription('Tenant hierarchy: nations, brands, regions, outlets, stations')
    .setVersion('1.0')
    .addBearerAuth()
    .build())
  SwaggerModule.setup('api/docs', app, doc)

  const port = process.env.ADMIN_SERVICE_PORT ?? 3002
  await app.listen(port)
  console.log(`Admin Service running on http://localhost:${port}`)
  console.log(`Swagger docs at   http://localhost:${port}/api/docs`)
}

bootstrap()
