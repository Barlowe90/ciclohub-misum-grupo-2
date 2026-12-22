import {
  Body,
  Controller,
  Get,
  HttpException,
  Post,
  Query,
  Render,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { httpErrorMessages } from '../common/filters/http-exception.filter';
import { GuestGuard } from '../common/guards/guest.guard';
import { endSession, startSession } from '../common/session';
import { AuthService, type LoginDto, type RegisterDto } from './auth.service';

function errorMessages(error: unknown): string[] {
  if (error instanceof HttpException) {
    return httpErrorMessages(error);
  }
  throw error;
}

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Get('registro')
  @UseGuards(GuestGuard)
  @Render('auth/register')
  showRegister() {
    return { title: 'Registro' };
  }

  @Post('registro')
  @UseGuards(GuestGuard)
  async register(@Body() body: RegisterDto, @Res() res: Response): Promise<void> {
    try {
      await this.authService.register(body);
      return res.redirect('/auth/login?registrado=1');
    } catch (error) {
      return res.status(400).render('auth/register', {
        title: 'Registro',
        errors: errorMessages(error),
        values: { nombre: body.nombre, email: body.email },
      });
    }
  }

  @Get('login')
  @UseGuards(GuestGuard)
  @Render('auth/login')
  showLogin(@Query('registrado') registered?: string) {
    return { title: 'Iniciar sesión', registered: Boolean(registered) };
  }

  @Post('login')
  @UseGuards(GuestGuard)
  async login(
    @Body() body: LoginDto = {},
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    try {
      const transportista = await this.authService.login(body);
      await startSession(req, transportista);
      return res.redirect('/panel');
    } catch (error) {
      const errors = errorMessages(error);
      return res.status((error as HttpException).getStatus()).render('auth/login', {
        title: 'Iniciar sesión',
        errors,
        values: { email: body.email },
      });
    }
  }

  @Post('logout')
  async logout(@Req() req: Request, @Res() res: Response): Promise<void> {
    await endSession(req, res);
    return res.redirect('/');
  }
}
