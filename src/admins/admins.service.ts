import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { hashPassword } from '../customers/utils/hash-password';
import { User } from '../database/entities/user.entity';
import { UserRole } from '../database/enums/user-role.enum';
import { isUniqueViolation } from '../database/utils/is-unique-violation';
import { UpdateAdminDto } from './dto/update-admin.dto';

const CRM_STAFF_ROLES = [UserRole.MANAGER, UserRole.ADMIN];

@Injectable()
export class AdminsService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  async findAll() {
    const admins = await this.userRepo.find({
      where: { role: In(CRM_STAFF_ROLES) },
    });

    return {
      admins: admins.map((admin) => this.toStaff(admin)),
      total: admins.length,
    };
  }

  async update(id: string, data: UpdateAdminDto) {
    const user = await this.findStaffOrThrow(id);
    const patch = this.toPatch(data);

    if (Object.keys(patch).length === 0) {
      throw new BadRequestException(
        'At least one of email, firstName, lastName, password or role is required',
      );
    }

    if (
      data.role &&
      data.role !== UserRole.ADMIN &&
      user.role === UserRole.ADMIN
    ) {
      await this.assertNotLastAdmin('Cannot change the role of the last admin');
    }

    if (data.email !== undefined) {
      user.email = data.email;
    }
    if (data.firstName !== undefined) {
      user.firstName = data.firstName;
    }
    if (data.lastName !== undefined) {
      user.lastName = data.lastName;
    }
    if (data.password !== undefined) {
      user.password = hashPassword(data.password);
    }
    if (data.role !== undefined) {
      user.role = data.role;
    }
    user.updatedAt = new Date();

    try {
      const saved = await this.userRepo.save(user);
      return this.toStaff(saved);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException(
          `User with email ${data.email ?? user.email} already exists`,
        );
      }
      throw error;
    }
  }

  async remove(id: string, actorId: string) {
    if (id === actorId) {
      throw new ForbiddenException('You cannot delete your own account');
    }

    const user = await this.findStaffOrThrow(id);

    if (user.role === UserRole.ADMIN) {
      await this.assertNotLastAdmin('Cannot delete the last admin');
    }

    await this.userRepo.delete(id);

    return { message: 'Account deleted' };
  }

  private toPatch(data: UpdateAdminDto): Partial<UpdateAdminDto> {
    const patch: Partial<UpdateAdminDto> = {};

    if (data.email !== undefined) {
      patch.email = data.email;
    }
    if (data.firstName !== undefined) {
      patch.firstName = data.firstName;
    }
    if (data.lastName !== undefined) {
      patch.lastName = data.lastName;
    }
    if (data.password !== undefined) {
      patch.password = data.password;
    }
    if (data.role !== undefined) {
      patch.role = data.role;
    }

    return patch;
  }

  private async findStaffOrThrow(id: string): Promise<User> {
    const user = await this.userRepo.findOne({
      where: { id, role: In(CRM_STAFF_ROLES) },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  private async assertNotLastAdmin(message: string) {
    const adminCount = await this.userRepo.count({
      where: { role: UserRole.ADMIN },
    });

    if (adminCount <= 1) {
      throw new ForbiddenException(message);
    }
  }

  private toStaff(user: User) {
    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName || '',
      lastName: user.lastName || '',
      role: user.role,
    };
  }
}
