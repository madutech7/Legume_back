import { Controller, Get, Put, Body, UseGuards, Param, Post, Delete } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles, Role } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { AddressDto } from './dto/address.dto';
import { UpdateUserRoleDto } from './dto/update-user-role.dto';

@ApiTags('users')
@ApiBearerAuth('access-token')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('profile')
  @ApiOperation({ summary: 'Obtenir le profil complet (avec adresses)' })
  async getProfile(@CurrentUser('id') userId: string) {
    return this.usersService.findProfile(userId);
  }

  @Put('profile')
  @ApiOperation({ summary: 'Mettre a jour le profil' })
  async updateProfile(@CurrentUser('id') userId: string, @Body() updateData: UpdateProfileDto) {
    return this.usersService.updateProfile(userId, updateData);
  }

  @Post('profile/password')
  @ApiOperation({ summary: 'Changer le mot de passe' })
  async changePassword(@CurrentUser('id') userId: string, @Body() data: ChangePasswordDto) {
    return this.usersService.changePassword(userId, data.oldPassword, data.newPassword);
  }

  @Get('addresses')
  @ApiOperation({ summary: 'Obtenir les adresses de l utilisateur' })
  async getAddresses(@CurrentUser('id') userId: string) {
    return this.usersService.getAddresses(userId);
  }

  @Post('addresses')
  @ApiOperation({ summary: 'Ajouter une adresse' })
  async addAddress(@CurrentUser('id') userId: string, @Body() addressData: AddressDto) {
    return this.usersService.addAddress(userId, addressData);
  }

  @Put('addresses/:id')
  @ApiOperation({ summary: 'Modifier une adresse' })
  async updateAddress(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() addressData: AddressDto
  ) {
    return this.usersService.updateAddress(userId, id, addressData);
  }

  @Delete('addresses/:id')
  @ApiOperation({ summary: 'Supprimer une adresse' })
  async deleteAddress(@CurrentUser('id') userId: string, @Param('id') id: string) {
    return this.usersService.deleteAddress(userId, id);
  }

  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  @Get('admin/all')
  @ApiOperation({ summary: 'Obtenir tous les utilisateurs (Admin)' })
  async getAllUsers() {
    return this.usersService.findAll();
  }

  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  @Put('admin/role/:id')
  @ApiOperation({ summary: 'Modifier le role (Admin)' })
  async updateRole(@Param('id') id: string, @Body() dto: UpdateUserRoleDto) {
    return this.usersService.updateRole(id, dto.role);
  }
}
