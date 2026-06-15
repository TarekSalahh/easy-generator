import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service';
import { SignUpDto } from './dto/sign-up.dto';
import { JwtPayload } from './strategies/jwt.strategy';

export interface AuthResult {
  accessToken: string;
  user: {
    id: string;
    email: string;
    name: string;
  };
}

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async signUp(dto: SignUpDto): Promise<AuthResult> {
    const user = await this.usersService.create(dto.email, dto.name, dto.password);
    return this.buildAuthResult(user.id as string, user.email, user.name);
  }

  async signIn(email: string, password: string): Promise<AuthResult> {
    const user = await this.usersService.findByEmail(email);

    // Constant-time comparison to prevent timing attacks
    const passwordMatches = user
      ? await bcrypt.compare(password, user.password)
      : await bcrypt.compare(password, '$2b$12$invalidhashfortimingprotection000000000000000000');

    if (!user || !passwordMatches) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return this.buildAuthResult(user.id as string, user.email, user.name);
  }

  private buildAuthResult(id: string, email: string, name: string): AuthResult {
    const payload: JwtPayload = { sub: id, email };
    return {
      accessToken: this.jwtService.sign(payload),
      user: { id, email, name },
    };
  }
}
