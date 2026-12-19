import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { FeedbackService, type SubmitFeedbackDto } from './feedback.service';

@ApiTags('Feedback')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('feedback')
export class FeedbackController {
  constructor(private readonly feedbackService: FeedbackService) {}

  @Post()
  @ApiOperation({ summary: 'Submit player or host feedback (tournament-based or platform-wide)' })
  submit(@CurrentUser('id') userId: string, @Body() body: SubmitFeedbackDto) {
    return this.feedbackService.submitFeedback(userId, body);
  }

  @Get('mine')
  @ApiOperation({ summary: 'List feedback submitted by the current user' })
  mine(@CurrentUser('id') userId: string) {
    return this.feedbackService.listMyFeedback(userId);
  }
}
