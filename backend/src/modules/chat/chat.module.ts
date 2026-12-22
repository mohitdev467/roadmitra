import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ChatController } from './controllers/chat.controller';
import { BookingMessage } from './entities/booking-message.entity';
import { ChatService } from './services/chat.service';

@Module({
  imports: [TypeOrmModule.forFeature([BookingMessage])],
  controllers: [ChatController],
  providers: [ChatService],
})
export class ChatModule {}
