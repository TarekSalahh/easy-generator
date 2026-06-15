import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { AllExceptionsFilter } from '../src/common/filters/http-exception.filter';
import { TransformInterceptor } from '../src/common/interceptors/transform.interceptor';
import { User } from '../src/users/schemas/user.schema';

describe('Auth (e2e)', () => {
  let app: INestApplication;
  let userModel: { deleteMany: (filter: object) => Promise<void> };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.useGlobalFilters(new AllExceptionsFilter());
    app.useGlobalInterceptors(new TransformInterceptor());

    await app.init();

    userModel = moduleFixture.get(getModelToken(User.name));
  });

  beforeEach(async () => {
    await userModel.deleteMany({});
  });

  afterAll(async () => {
    await userModel.deleteMany({});
    await app.close();
  });

  const validUser = {
    email: 'test@example.com',
    name: 'Test User',
    password: 'P@ssw0rd!',
  };

  describe('POST /api/auth/sign-up', () => {
    it('should register a new user and return a token', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/sign-up')
        .send(validUser)
        .expect(201);

      expect(res.body.data.accessToken).toBeDefined();
      expect(res.body.data.user.email).toBe(validUser.email);
      expect(res.body.data.user.password).toBeUndefined();
    });

    it('should return 409 when email already exists', async () => {
      await request(app.getHttpServer()).post('/api/auth/sign-up').send(validUser);

      await request(app.getHttpServer())
        .post('/api/auth/sign-up')
        .send(validUser)
        .expect(409);
    });

    it('should return 400 for invalid email', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/sign-up')
        .send({ ...validUser, email: 'not-an-email' })
        .expect(400);
    });

    it('should return 400 for short name', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/sign-up')
        .send({ ...validUser, name: 'AB' })
        .expect(400);
    });

    it('should return 400 for weak password', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/sign-up')
        .send({ ...validUser, password: 'password' })
        .expect(400);
    });
  });

  describe('POST /api/auth/sign-in', () => {
    beforeEach(async () => {
      await request(app.getHttpServer()).post('/api/auth/sign-up').send(validUser);
    });

    it('should return a token for valid credentials', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/sign-in')
        .send({ email: validUser.email, password: validUser.password })
        .expect(200);

      expect(res.body.data.accessToken).toBeDefined();
    });

    it('should return 401 for wrong password', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/sign-in')
        .send({ email: validUser.email, password: 'WrongPassword!' })
        .expect(401);
    });

    it('should return 401 for unknown email', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/sign-in')
        .send({ email: 'nobody@example.com', password: validUser.password })
        .expect(401);
    });
  });

  describe('GET /api/auth/profile', () => {
    let token: string;

    beforeEach(async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/sign-up')
        .send(validUser);
      token = res.body.data.accessToken as string;
    });

    it('should return the current user profile with a valid token', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/auth/profile')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(res.body.data.email).toBe(validUser.email);
      expect(res.body.data.password).toBeUndefined();
    });

    it('should return 401 without a token', async () => {
      await request(app.getHttpServer())
        .get('/api/auth/profile')
        .expect(401);
    });

    it('should return 401 with an invalid token', async () => {
      await request(app.getHttpServer())
        .get('/api/auth/profile')
        .set('Authorization', 'Bearer invalidtoken')
        .expect(401);
    });
  });
});
