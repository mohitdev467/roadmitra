import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MechanicsModule } from '../mechanics/mechanics.module';
import { UsersModule } from '../users/users.module';
import { Garage } from './entities/garage.entity';
import { GaragesController } from './controllers/garages.controller';
import { GaragesService } from './services/garages.service';

@Module({
  imports: [TypeOrmModule.forFeature([Garage]), UsersModule, MechanicsModule],
  controllers: [GaragesController],
  providers: [GaragesService],
  exports: [GaragesService],
})
export class GaragesModule {}
