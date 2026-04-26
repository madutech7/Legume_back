import { Controller, Get, Put, Post, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { AdminService } from './admin.service';
import { Roles, Role } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { UpdateOrderStatusDto } from '../orders/dto/update-order-status.dto';

@ApiTags('admin')
@ApiBearerAuth('access-token')
@UseGuards(RolesGuard)
@Roles(Role.ADMIN)
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('dashboard')
  @ApiOperation({ summary: 'Statistiques du dashboard' })
  async getDashboard() {
    return this.adminService.getDashboardStats();
  }

  @Get('orders')
  @ApiOperation({ summary: 'Liste de toutes les commandes' })
  async getOrders() {
    return this.adminService.findAllOrders();
  }

  @Put('orders/:id/status')
  @ApiOperation({ summary: 'Changer le statut d une commande' })
  async updateStatus(@Param('id') id: string, @Body() dto: UpdateOrderStatusDto) {
    return this.adminService.updateOrderStatus(id, dto.status);
  }

  @Post('newsletter/send')
  @ApiOperation({ summary: 'Envoyer une campagne newsletter' })
  async sendNewsletter(@Body() body: { subject: string; html: string }) {
    return this.adminService.sendNewsletter(body.subject, body.html);
  }
}
