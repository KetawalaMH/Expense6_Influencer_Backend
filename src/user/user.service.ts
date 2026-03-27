import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async findByEmail(email: string): Promise<User | null> {
    return this.userRepository.findOne({ where: { email } });
  }

  async findByUserIdToLogOut(user_id: string): Promise<User | null> {
    return this.userRepository.findOne({ where: { id: user_id } });
  }

  async invalidateToken(user_id: string): Promise<boolean> {
    const result = await this.userRepository.update(
      { id: user_id },
      { token: null },
    );
    return result.affected !== undefined && result.affected > 0;
  }
}
