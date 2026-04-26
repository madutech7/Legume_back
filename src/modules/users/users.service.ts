import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User, UserRole } from './user.entity';
import { Address } from './address.entity';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { AddressDto } from './dto/address.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(Address) private readonly addressRepo: Repository<Address>,
  ) {}

  async findProfile(id: string): Promise<User> {
    const user = await this.userRepo.findOne({
      where: { id },
      relations: ['addresses'],
    });
    if (!user) throw new NotFoundException('Utilisateur non trouve');
    return user;
  }

  async updateProfile(id: string, updateData: UpdateProfileDto): Promise<User> {
    const payload: Partial<User> = {};

    if (updateData.firstName !== undefined) payload.firstName = updateData.firstName;
    if (updateData.lastName !== undefined) payload.lastName = updateData.lastName;
    if (updateData.phone !== undefined) payload.phone = updateData.phone;

    if (Object.keys(payload).length > 0) {
      await this.userRepo.update(id, payload);
    }

    return this.findProfile(id);
  }

  async findAll(): Promise<User[]> {
    return this.userRepo.find({
      select: ['id', 'email', 'firstName', 'lastName', 'role', 'isActive', 'createdAt']
    });
  }

  async updateRole(id: string, role: UserRole): Promise<User> {
    await this.userRepo.update(id, { role });
    return this.findProfile(id);
  }

  async getAddresses(userId: string): Promise<Address[]> {
    return this.addressRepo.find({ where: { userId } });
  }

  async addAddress(userId: string, data: AddressDto): Promise<Address> {
    const address = this.addressRepo.create({ ...data, userId });
    return this.addressRepo.save(address);
  }

  async updateAddress(userId: string, id: string, data: AddressDto): Promise<Address> {
    const address = await this.addressRepo.findOne({ where: { id, userId } });
    if (!address) throw new NotFoundException('Adresse non trouvee');
    Object.assign(address, data);
    return this.addressRepo.save(address);
  }

  async deleteAddress(userId: string, id: string) {
    const address = await this.addressRepo.findOne({ where: { id, userId } });
    if (!address) throw new NotFoundException('Adresse non trouvee');
    await this.addressRepo.remove(address);
    return { id };
  }

  async changePassword(userId: string, oldPass: string, newPass: string) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('Utilisateur non trouve');

    if (oldPass === newPass) {
      throw new BadRequestException('Le nouveau mot de passe doit etre different');
    }

    const isValid = await user.validatePassword(oldPass);
    if (!isValid) throw new BadRequestException('Ancien mot de passe incorrect');

    user.password = newPass;
    await this.userRepo.save(user);
    return { success: true };
  }
}
