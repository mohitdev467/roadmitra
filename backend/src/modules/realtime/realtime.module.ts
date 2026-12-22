import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { MechanicsModule } from '../mechanics/mechanics.module';
import { EventsGateway } from './gateways/events.gateway';
import { RealtimeService } from './services/realtime.service';

@Global()
@Module({
  imports: [JwtModule.register({}), MechanicsModule],
  providers: [RealtimeService, EventsGateway],
  exports: [RealtimeService],
})
export class RealtimeModule {}
