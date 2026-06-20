import { NestFactory } from '@nestjs/core'
import { ValidationPipe, VersioningType } from '@nestjs/common'
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger'
import helmet from 'helmet'
import { AppModule } from './app.module'

async function bootstrap() {
  const app = await NestFactory.create(AppModule)

  app.use(helmet())
  app.enableCors({
    origin: process.env.CORS_ORIGINS?.split(',') ?? ['http://localhost:3000'],
  })

  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' })
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }))
  app.setGlobalPrefix('api')

  const config = new DocumentBuilder()
    .setTitle('Finance Service')
    .setDescription('Chart of accounts, ledger, tax engine, cash reconciliation')
    .setVersion('1.0')
    .addBearerAuth()
    .build()
  SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, config))

  const port = process.env.FINANCE_SERVICE_PORT ?? 3004
  await app.listen(port)
  console.log(`Finance Service running on http://localhost:${port}`)
  console.log(`Swagger docs at   http://localhost:${port}/api/docs`)
}
bootstrap()
