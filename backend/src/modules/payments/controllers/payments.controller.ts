import { Body, Controller, Get, HttpCode, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser, Roles } from '../../../common/decorators';
import { PaginationQueryDto } from '../../../common/dto/pagination.dto';
import { Role } from '../../../common/enums';
import { CashPaymentDto, CreateOrderDto, MembershipOrderDto, VerifyPaymentDto, WalletTopupDto } from '../dto/payments.dto';
import { PaymentsService } from '../services/payments.service';

@ApiTags('Payments')
@ApiBearerAuth()
@Controller('payments')
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Post('order')
  @Roles(Role.CUSTOMER)
  createOrder(@CurrentUser() user: AuthUser, @Body() dto: CreateOrderDto) {
    return this.payments.createOrder(dto.bookingId, user.id);
  }

  @Post('membership-order')
  @Roles(Role.CUSTOMER)
  membershipOrder(@CurrentUser() user: AuthUser, @Body() dto: MembershipOrderDto) {
    return this.payments.createMembershipOrder(user.id, dto.planId, dto.vehicleNumber);
  }

  @Post('wallet-topup')
  @Roles(Role.MECHANIC, Role.GARAGE_OWNER)
  walletTopup(@CurrentUser() user: AuthUser, @Body() dto: WalletTopupDto) {
    return this.payments.createWalletTopup(user, dto);
  }

  @Post('verify')
  @HttpCode(200)
  @Roles(Role.CUSTOMER, Role.MECHANIC, Role.GARAGE_OWNER)
  verify(@CurrentUser() user: AuthUser, @Body() dto: VerifyPaymentDto) {
    return this.payments.verify(dto, user);
  }

  @Post('cash')
  @HttpCode(200)
  @Roles(Role.MECHANIC)
  cash(@CurrentUser() user: AuthUser, @Body() dto: CashPaymentDto) {
    return this.payments.recordCash(dto.bookingId, user.id);
  }

  @Get()
  list(@CurrentUser() user: AuthUser, @Query() q: PaginationQueryDto) {
    return this.payments.list(user, q);
  }
}
