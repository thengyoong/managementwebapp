import 'reflect-metadata'
import { NestFactory } from '@nestjs/core'
import { AppModule } from './app.module'
import { VersioningType } from '@nestjs/common'
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger'
import helmet from 'helmet'

async function bootstrap() {
  const app = await NestFactory.create(AppModule)
  app.use(helmet())
  app.enableCors({ origin: process.env.CORS_ORIGINS?.split(',') ?? '*' })
  app.enableVersioning({ type: VersioningType.URI })
  app.useGlobalPipes(require('@nestjs/common').ValidationPipe ? new (require('@nestjs/common').ValidationPipe)({ whitelist: true, transform: true }) : undefined)

  const config = new DocumentBuilder()
    .setTitle('SCM Service')
    .setDescription('Supply Chain Management — Inventory & Recipes')
    .setVersion('1.0')
    .addBearerAuth()
    .build()
  const document = SwaggerModule.createDocument(app, config)
  SwaggerModule.setup('api/docs', app, document)

  const port = process.env.SCM_SERVICE_PORT ?? 3006
  await app.listen(port)
  console.log(`SCM service running on port ${port}`)
}
bootstrap()
