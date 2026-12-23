import { Body, Controller, Get, Headers, Post } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Public } from '../../../common/decorators';
import { Role } from '../../../common/enums';
import { AssistantChatDto } from '../dto/assistant.dto';
import { AssistantActor, AssistantService } from '../services/assistant.service';

@Controller('assistant')
export class AssistantController {
  constructor(
    private readonly assistant: AssistantService,
    private readonly jwt: JwtService,
  ) {}

  @Public()
  @Get('status')
  status() {
    return this.assistant.status();
  }

  @Public()
  @Post('chat')
  chat(@Body() dto: AssistantChatDto, @Headers('authorization') authHeader?: string) {
    let actor: AssistantActor | undefined;
    if (authHeader?.startsWith('Bearer ')) {
      try {
        const payload = this.jwt.verify<{ sub: string; role: Role; name?: string }>(authHeader.slice(7));
        if (payload?.sub && payload?.role) {
          actor = { id: payload.sub, role: payload.role, name: payload.name };
        }
      } catch {
        // Invalid/expired token — continue as guest
      }
    }
    return this.assistant.chat(dto.message, dto.history, actor);
  }
}
