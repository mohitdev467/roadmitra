import { Controller, Get, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiTags } from '@nestjs/swagger';
import { Public } from '../../../common/decorators';
import { MailService } from '../services/mail.service';

@ApiTags('Mail (dev)')
@Controller('mail')
export class MailController {
  constructor(
    private readonly mail: MailService,
    private readonly config: ConfigService,
  ) {}

  /** Only available outside production when SMTP is not configured. */
  @Public()
  @Get('dev-outbox')
  outbox() {
    if (this.config.get('env') === 'production' || !this.mail.isConsoleMode) throw new NotFoundException();
    return this.mail.devOutbox();
  }
}
