import { ApiProperty } from '@nestjs/swagger';

export class HeartbeatSessionRequest {
  @ApiProperty({ example: '0009000000000000' })
  xuid: string;
}
