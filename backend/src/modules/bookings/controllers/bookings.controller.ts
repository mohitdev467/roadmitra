import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser, Roles } from '../../../common/decorators';
import { Role } from '../../../common/enums';
import {
  ArriveDto,
  AssignMechanicDto,
  CancelBookingDto,
  CreateBookingDto,
  ListBookingsQueryDto,
  QuoteDto,
  RateBookingDto,
  RespondQuoteDto,
} from '../dto/bookings.dto';
import { BookingDemoService } from '../services/booking-demo.service';
import { BookingsService } from '../services/bookings.service';

/** Every mutation answers with the actor-specific view (OTP for the customer, masked phones, trust info). */
@ApiTags('Bookings')
@ApiBearerAuth()
@Controller('bookings')
export class BookingsController {
  constructor(
    private readonly bookings: BookingsService,
    private readonly demo: BookingDemoService,
  ) {}

  private view(id: string, user: AuthUser) {
    return this.bookings.getForActor(id, user);
  }

  @Post()
  @Roles(Role.CUSTOMER)
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateBookingDto) {
    return this.bookings.create(user.id, dto);
  }

  @Get()
  list(@CurrentUser() user: AuthUser, @Query() q: ListBookingsQueryDto) {
    return this.bookings.list(user, q);
  }

  @Get('active')
  @Roles(Role.CUSTOMER, Role.MECHANIC)
  active(@CurrentUser() user: AuthUser) {
    return this.bookings.active(user);
  }

  @Get('open')
  @Roles(Role.MECHANIC)
  openForMechanic(@CurrentUser() user: AuthUser) {
    return this.bookings.openForMechanic(user.id);
  }

  @Get('open/garage')
  @Roles(Role.GARAGE_OWNER)
  openForOwner(@CurrentUser() user: AuthUser) {
    return this.bookings.openForOwner(user.id);
  }

  @Get(':id')
  get(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.view(id, user);
  }

  @Post(':id/accept')
  @HttpCode(200)
  @Roles(Role.MECHANIC)
  async accept(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    await this.bookings.accept(id, user.id);
    return this.view(id, user);
  }

  @Post(':id/assign')
  @HttpCode(200)
  @Roles(Role.GARAGE_OWNER)
  async assign(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: AssignMechanicDto) {
    await this.bookings.assign(id, user.id, dto.mechanicUserId);
    return this.view(id, user);
  }

  @Post(':id/arrive')
  @HttpCode(200)
  @Roles(Role.MECHANIC)
  async arrive(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ArriveDto) {
    await this.bookings.arrive(id, user.id, dto.otp);
    return this.view(id, user);
  }

  @Post(':id/quote')
  @HttpCode(200)
  @Roles(Role.MECHANIC)
  async quote(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: QuoteDto) {
    await this.bookings.quote(id, user.id, dto.items);
    return this.view(id, user);
  }

  @Post(':id/quote/respond')
  @HttpCode(200)
  @Roles(Role.CUSTOMER)
  async respond(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: RespondQuoteDto) {
    await this.bookings.respondToQuote(id, user.id, dto.approve);
    return this.view(id, user);
  }

  @Post(':id/complete')
  @HttpCode(200)
  @Roles(Role.MECHANIC)
  async complete(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    await this.bookings.complete(id, user.id);
    return this.view(id, user);
  }

  @Post(':id/cancel')
  @HttpCode(200)
  async cancel(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: CancelBookingDto) {
    await this.bookings.cancel(id, user, dto.reason);
    return this.view(id, user);
  }

  @Post(':id/rate')
  @HttpCode(200)
  @Roles(Role.CUSTOMER)
  async rate(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: RateBookingDto) {
    await this.bookings.rate(id, user.id, dto.rating, dto.review);
    return this.view(id, user);
  }

  /** Dev / demo only: performs the mechanic's next step on the customer's own booking. */
  @Post(':id/demo/advance')
  @HttpCode(200)
  @Roles(Role.CUSTOMER)
  async demoAdvance(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    const result = await this.demo.advance(id, user.id);
    return { ...result, booking: await this.view(id, user) };
  }

  @Post(':id/share')
  @HttpCode(200)
  @Roles(Role.CUSTOMER)
  share(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.bookings.share(id, user.id);
  }
}
