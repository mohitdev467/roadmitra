import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Role } from '../../../common/enums';
import { MechanicsService } from '../../mechanics/services/mechanics.service';
import { RealtimeService } from '../../realtime/services/realtime.service';
import { Booking } from '../entities/booking.entity';

/**
 * Pushes a request to nearby partners, Uber/Rapido style:
 * wave 1 rings the closest few, later waves ring everyone inside the (growing) search radius.
 */
@Injectable()
export class BookingDispatchService {
  constructor(
    private readonly mechanics: MechanicsService,
    private readonly realtime: RealtimeService,
    private readonly config: ConfigService,
  ) {}

  async notify(booking: Pick<Booking, 'id' | 'code' | 'type' | 'vehicleType' | 'address' | 'latitude' | 'longitude' | 'scheduledAt' | 'preferredMechanicId' | 'searchRadiusKm'>, firstWave: boolean) {
    const payload = {
      bookingId: booking.id,
      code: booking.code,
      type: booking.type,
      vehicleType: booking.vehicleType,
      address: booking.address,
      scheduledAt: booking.scheduledAt,
      radiusKm: booking.searchRadiusKm,
    };
    if (booking.preferredMechanicId) {
      this.realtime.toUser(booking.preferredMechanicId, 'booking:new', payload);
      return 1;
    }
    const nearby = await this.mechanics.findNearby({
      lat: booking.latitude,
      lng: booking.longitude,
      vehicleType: booking.vehicleType,
      radiusKm: booking.searchRadiusKm,
    });
    const targets = firstWave ? nearby.slice(0, this.config.get<number>('dispatch.firstWaveSize')) : nearby;
    for (const m of targets) this.realtime.toUser(m.mechanicId, 'booking:new', { ...payload, distanceKm: m.distanceKm });
    this.realtime.toRole(Role.GARAGE_OWNER, 'booking:open', payload);
    return targets.length;
  }
}
