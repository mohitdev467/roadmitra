import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser, Roles } from '../../../common/decorators';
import { Role } from '../../../common/enums';
import { WalletQueryDto } from '../dto/wallet.dto';
import { WalletService } from '../services/wallet.service';

@ApiTags('Wallet')
@ApiBearerAuth()
@Controller('wallet')
export class WalletController {
  constructor(private readonly wallet: WalletService) {}

  @Get()
  @Roles(Role.MECHANIC, Role.GARAGE_OWNER)
  summary(@CurrentUser() user: AuthUser, @Query() q: WalletQueryDto) {
    return this.wallet.summary(user, q);
  }

  @Get('dues')
  @Roles(Role.SUPER_ADMIN)
  dues() {
    return this.wallet.dues();
  }
}
