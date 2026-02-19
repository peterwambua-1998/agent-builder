import {
    Controller,
    Post,
    Body,
    Inject,
    Get,
    Req,
    UseGuards,
    Delete,
    Param,
    Patch,
    UnauthorizedException,
    InternalServerErrorException,
    BadRequestException,
    Put,
    Query,
    Res
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { catchError, firstValueFrom, timeout } from 'rxjs';
import {
    LoginDto,
    RegisterDto,
    UpdatePasswordDto,
    UpdateUserDto
} from '@app/common/dto/auth.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import {
    CreateMemberDto,
    UpdateMemberDto,
    AssignRoleToMemberDto
} from 'apps/auth/src/members/dto/member.dto';
import {
    CreatePermissionDto,
    UpdatePermissionDto
} from 'apps/auth/src/permissions/dto/permission.dto';
import {
    CreateRoleDto,
    UpdateRoleDto
    // AssignPermissionToRoleDto,
} from 'apps/auth/src/roles/dto/role.dto';
import {
    CreateGroupDto,
    UpdateGroupDto
} from 'apps/auth/src/groups/dto/group.dto';
import { DepartmentStatus } from 'apps/auth/src/departments/models/department.model';
import {
    CreateDepartmentDto,
    UpdateDepartmentDto
} from 'apps/auth/src/departments/dto/department.dto';
import { CreateNavigationMenuDto } from 'apps/auth/src/navigation-menu/dto/create-navigation-menu.dto';
import { UpdateNavigationMenuDto } from 'apps/auth/src/navigation-menu/dto/update-navigation-menu.dto';
import {
    CreateDesignationDto,
    CreateDesignationRequestDto,
    UpdateDesignationDto
} from 'apps/auth/src/designation/dto/desgnation.dto';
import { Public } from './decorators/user.decorator';
import { AuthGuard } from '@nestjs/passport';
import { GoogleAuthGuard } from './guards/google-auth.guard';
import { Request, Response } from 'express';

@Controller('auth')
export class AuthGatewayController {
    constructor(@Inject('AUTH_SERVICE') private authClient: ClientProxy) {}

    @Post('register')
    async register(@Body() registerDto: RegisterDto) {
        return await firstValueFrom(
            this.authClient.send('auth.register', registerDto)
        );
    }

    @Post('login')
    async login(@Body() loginDto: LoginDto) {
        return await firstValueFrom(
            this.authClient.send('auth.login', loginDto)
        );
    }
    @Public()
  @Get('users')
@UseGuards(JwtAuthGuard)
async getAllUsers(@Req() request: any) {
  // const userId = request.user?.id;
  // if (!userId) {
  //   throw new UnauthorizedException('User ID not found in token');
  // }
  return await firstValueFrom(
    this.authClient.send('auth.getAllUsers', {}),
  );
}

    @UseGuards(JwtAuthGuard)
    @Put('update-profile')
    async updateProfile(@Req() req: any, @Body() updateUserDto: UpdateUserDto) {
        try {
            const userId = req.user?.id || req.user?.sub;
            if (!userId) {
                throw new UnauthorizedException('User not authenticated');
            }
            const payload = {
                userId,
                updateUserDto
            };
            const result = await firstValueFrom(
                this.authClient.send('auth.updateUserDetails', payload)
            );
            return result;
        } catch (error) {
            console.error('Update profile error:', error);
            throw error;
        }
    }

    @UseGuards(JwtAuthGuard)
    @Put('update-password')
    async updatePassword(
        @Req() req: any,
        @Body() updatePasswordDto: UpdatePasswordDto
    ) {
        try {
            const userId = req.user?.id || req.user?.sub;

            if (!userId) {
                throw new UnauthorizedException('User not authenticated');
            }

            const result = await firstValueFrom(
                this.authClient.send('auth.updatePassword', {
                    userId,
                    updatePasswordDto
                })
            );

            return result;
        } catch (error) {
            console.error('Update password error:', error);
            throw error;
        }
    }

    @Post('request-password-reset')
    async requestPasswordReset(@Body() body: { email: string }) {
        try {
            if (!body.email) {
                throw new BadRequestException('Email is required');
            }

            const result = await firstValueFrom(
                this.authClient.send('auth.requestPasswordReset', {
                    email: body.email
                })
            );

            return result;
        } catch (error) {
            console.error('Request password reset error:', error);
            throw error;
        }
    }

    /**
     * Verify reset token validity
     * GET /auth/verify-reset-token?token=xxx
     */
    @Get('verify-reset-token')
    async verifyResetToken(@Query('token') token: string) {
        try {
            if (!token) {
                throw new BadRequestException('Reset token is required');
            }

            const result = await firstValueFrom(
                this.authClient.send('auth.verifyResetToken', { token })
            );

            return result;
        } catch (error) {
            console.error('Verify reset token error:', error);
            throw error;
        }
    }

    /**
     * Reset password using token
     * POST /auth/reset-password
     * Body: { token: string, newPassword: string, confirmPassword: string }
     */
    @Post('reset-password')
    async resetPassword(
        @Body()
        body: {
            token: string;
            newPassword: string;
            confirmPassword: string;
        }
    ) {
        try {
            if (!body.token || !body.newPassword) {
                throw new BadRequestException(
                    'Token and new password are required'
                );
            }

            if (body.newPassword !== body.confirmPassword) {
                throw new BadRequestException('Passwords do not match');
            }

            if (body.newPassword.length < 8) {
                throw new BadRequestException(
                    'Password must be at least 8 characters long'
                );
            }

            const result = await firstValueFrom(
                this.authClient.send('auth.resetPassword', {
                    token: body.token,
                    newPassword: body.newPassword
                })
            );

            return result;
        } catch (error) {
            console.error('Reset password error:', error);
            throw error;
        }
    }

    @Get('google/login')
    @Public()
    @UseGuards(GoogleAuthGuard)
    async googleLogin(): Promise<void> {}

   @Get('google/callback')
@Public()
@UseGuards(GoogleAuthGuard)
async googleCallback(
    @Req() req: Request,
    @Res() res: Response
): Promise<void> {
    try {
        const user = (req as any).user;
        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';

        console.log('🔍 Google callback received user:', user);

        if (!user) {
            throw new UnauthorizedException('No user profile from Google');
        }

        console.log('📤 Sending to auth microservice:', user);

        const result = await firstValueFrom(
            this.authClient.send('auth.googleAuth', user).pipe(
                timeout(10000),
                catchError((error) => {
                    console.error('❌ Microservice error:', error);
                    throw new InternalServerErrorException({
                        message: 'Authentication service failed',
                        details: error.message || error.toString()
                    });
                })
            )
        );

        console.log('✅ Auth microservice result:', result);

        if (result.success) {
            const redirectUrl = `${frontendUrl}/auth/callback?token=${result.accessToken}&user=${encodeURIComponent(JSON.stringify(result.user))}`;
            console.log('🔀 Redirecting to:', redirectUrl);
            res.redirect(redirectUrl); // ✅ Only ONE redirect
        } else {
            console.error('❌ Auth failed, result:', result);
            res.redirect(`${frontendUrl}/login?error=authentication_failed`);
        }
    } catch (error) {
        console.error('❌ [Gateway] Google callback error:', error);
        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
        res.redirect(`${frontendUrl}/login?error=authentication_failed&details=${encodeURIComponent(error.message)}`);
    }
}

    @Get('user/get')
    @UseGuards(JwtAuthGuard)
    async getAuthenticatedUser(@Req() request: any) {
        return request.user;
    }

    @Post('logout')
    @UseGuards(JwtAuthGuard)
    async logout() {
        return { message: 'Logged out successfully' };
    }

    // Member Endpoints
    @Post('members')
    @UseGuards(JwtAuthGuard)
    async createMember(
        @Req() request: any,
        @Body() createMemberDto: CreateMemberDto
    ) {
        try {
            console.log('Gateway received:', createMemberDto);
            console.log('User from token:', request.user);

            const payload = { ...createMemberDto, userId: request.user.id };
            console.log('Sending to microservice:', payload);

            const result = await firstValueFrom(
                this.authClient.send('members.create', payload).pipe(
                    timeout(5000), // Add timeout
                    catchError((err) => {
                        console.error('Microservice communication error:', err);
                        throw new InternalServerErrorException(
                            'Failed to create member'
                        );
                    })
                )
            );

            return result;
        } catch (error) {
            console.error('Gateway error:', error);
            throw error;
        }
    }

    @Get('members')
    @UseGuards(JwtAuthGuard)
    async findAllMembers(@Req() request: any) {
        const userId = request.user?.id;
        if (!userId) {
            throw new UnauthorizedException('User ID not found in token');
        }
        return await firstValueFrom(
            this.authClient.send('members.findAll', { userId })
        );
    }

    @Get('members/:id')
    @UseGuards(JwtAuthGuard)
    async findOneMember(@Req() request: any, @Param('id') id: string) {
        const userId = request.user?.id;
        if (!userId) {
            throw new UnauthorizedException('User ID not found in token');
        }
        return await firstValueFrom(
            this.authClient.send('members.findOne', { id, userId })
        );
    }

    @Patch('members/:id')
    @UseGuards(JwtAuthGuard)
    async updateMember(
        @Req() request: any,
        @Param('id') id: string,
        @Body() updateMemberDto: UpdateMemberDto
    ) {
        try {
            console.log('=== GATEWAY UPDATE START ===');
            console.log('Request ID:', id);
            console.log('User ID:', request.user.id); // Changed from request.user.userId to request.user.id for consistency
            console.log('Update Data:', updateMemberDto);

            const userId = request.user?.id;
            if (!userId) {
                throw new UnauthorizedException('User ID not found in token');
            }

            const payload = {
                id,
                userId,
                data: updateMemberDto
            };

            console.log(
                'Sending payload to microservice:',
                JSON.stringify(payload)
            );

            const result = await firstValueFrom(
                this.authClient.send('members.update', payload)
            );

            console.log('Received result from microservice:', {
                id: result?.id,
                email: result?.email,
                success: !!result
            });
            console.log('=== GATEWAY UPDATE END ===');

            return result;
        } catch (error) {
            console.error('Gateway error in updateMember:', error);
            throw error;
        }
    }

    @Delete('members/:id')
    @UseGuards(JwtAuthGuard)
    async deleteMember(@Req() request: any, @Param('id') id: string) {
        const userId = request.user?.id;
        if (!userId) {
            throw new UnauthorizedException('User ID not found in token');
        }
        return await firstValueFrom(
            this.authClient.send('members.delete', { id, userId })
        );
    }

    @Post('members/:memberId/assign-role')
    @UseGuards(JwtAuthGuard)
    async assignRoleToMember(
        @Req() request: any,
        @Param('memberId') memberId: string,
        @Body() assignRoleDto: AssignRoleToMemberDto
    ) {
        // 🔍 DEBUG: Log the entire user object to understand its structure
        console.log(
            'Full request.user object:',
            JSON.stringify(request.user, null, 2)
        );
        console.log('request.user.sub:', request.user.sub);
        console.log('request.user.id:', request.user.id);
        console.log('request.user.userId:', request.user.userId);
        // Try different possible user ID properties
        const userId =
            request.user.sub || request.user.id || request.user.userId;

        if (!userId) {
            throw new BadRequestException('User ID not found in JWT token');
        }
        return await firstValueFrom(
            this.authClient.send('members.assignRole', {
                memberId,
                userId,
                data: assignRoleDto
            })
        );
    }

    @Delete('members/:memberId/remove-role/:roleId')
    @UseGuards(JwtAuthGuard)
    async removeRoleFromMember(
        @Req() request: any,
        @Param('memberId') memberId: string,
        @Param('roleId') roleId: string
    ) {
        const userId = request.user?.id;
        if (!userId) {
            throw new UnauthorizedException('User ID not found in token');
        }
        return await firstValueFrom(
            this.authClient.send('members.removeRole', {
                memberId,
                userId,
                roleId
            })
        );
    }

    @Get('members/:memberId/permissions')
    @UseGuards(JwtAuthGuard)
    async getMemberPermissions(
        @Req() request: any,
        @Param('memberId') memberId: string
    ) {
        const userId = request.user?.id;
        if (!userId) {
            throw new UnauthorizedException('User ID not found in token');
        }
        return await firstValueFrom(
            this.authClient.send('members.getPermissions', { memberId, userId })
        );
    }

    @Public()
    @Patch('members/:memberId/reset-password')
    async resetMemberPassword(
        @Req() request: any,
        @Param('memberId') memberId: string,
        @Body()
        body: { userId: string; currentPassword: string; newPassword: string }
    ) {
        const { userId, currentPassword, newPassword } = body;

        if (!userId) {
            throw new BadRequestException('User ID is required');
        }

        if (!currentPassword) {
            throw new BadRequestException('Current password is required');
        }

        if (!newPassword) {
            throw new BadRequestException('New password is required');
        }

        return await firstValueFrom(
            this.authClient.send('members.resetPassword', {
                memberId,
                userId,
                currentPassword,
                newPassword
            })
        );
    }

    // Role Endpoints
    @Post('roles')
    @UseGuards(JwtAuthGuard)
    async createRole(
        @Req() request: any,
        @Body() createRoleDto: CreateRoleDto
    ) {
        const userId = request.user?.id;
        if (!userId) {
            throw new UnauthorizedException('User ID not found in token');
        }
        return await firstValueFrom(
            this.authClient.send('roles.create', {
                userId,
                data: createRoleDto // Wrap in 'data' property
            })
        );
    }

    @Get('roles')
    @UseGuards(JwtAuthGuard)
    async findAllRoles(@Req() request: any) {
        const userId = request.user?.id;
        if (!userId) {
            throw new UnauthorizedException('User ID not found in token');
        }
        return await firstValueFrom(
            this.authClient.send('roles.findAll', { userId })
        );
    }

    @Get('roles/:id')
    @UseGuards(JwtAuthGuard)
    async findOneRole(@Req() request: any, @Param('id') id: string) {
        const userId = request.user?.id;
        if (!userId) {
            throw new UnauthorizedException('User ID not found in token');
        }
        return await firstValueFrom(
            this.authClient.send('roles.findOne', { id, userId })
        );
    }

    @Patch('roles/:id')
    @UseGuards(JwtAuthGuard)
    async updateRole(
        @Req() request: any,
        @Param('id') id: string,
        @Body() updateRoleDto: UpdateRoleDto
    ) {
        const userId = request.user?.id;
        if (!userId) {
            throw new UnauthorizedException('User ID not found in token');
        }
        return await firstValueFrom(
            this.authClient.send('roles.update', {
                id,
                userId,
                data: updateRoleDto
            })
        );
    }

    @Delete('roles/:id')
    @UseGuards(JwtAuthGuard)
    async deleteRole(@Req() request: any, @Param('id') id: string) {
        const userId = request.user?.id;
        if (!userId) {
            throw new UnauthorizedException('User ID not found in token');
        }
        return await firstValueFrom(
            this.authClient.send('roles.delete', { id, userId })
        );
    }

    @Post('roles/:roleId/assign-permission')
    @UseGuards(JwtAuthGuard)
    async assignPermissionToRole(
        @Req() request: any,
        @Param('roleId') roleId: string,
        @Body() assignPermissionDto: any
    ) {
        const userId = request.user?.id;
        if (!userId) {
            throw new UnauthorizedException('User ID not found in token');
        }
        return await firstValueFrom(
            this.authClient.send('roles.assignPermission', {
                roleId,
                userId,
                data: assignPermissionDto
            })
        );
    }

    @Delete('roles/:roleId/remove-permission/:permissionId')
    @UseGuards(JwtAuthGuard)
    async removePermissionFromRole(
        @Req() request: any,
        @Param('roleId') roleId: string,
        @Param('permissionId') permissionId: string
    ) {
        const userId = request.user?.id;
        if (!userId) {
            throw new UnauthorizedException('User ID not found in token');
        }
        return await firstValueFrom(
            this.authClient.send('roles.removePermission', {
                roleId,
                userId,
                permissionId
            })
        );
    }

    @Get('roles/:roleId/permissions')
    @UseGuards(JwtAuthGuard)
    async getRolePermissions(
        @Req() request: any,
        @Param('roleId') roleId: string
    ) {
        const userId = request.user?.id;
        if (!userId) {
            throw new UnauthorizedException('User ID not found in token');
        }
        return await firstValueFrom(
            this.authClient.send('roles.getPermissions', { id: roleId, userId })
        );
    }

    // Permission Endpoints
    @Post('permissions')
    @UseGuards(JwtAuthGuard)
    async createPermission(
        @Req() request: any,
        @Body() createPermissionDto: CreatePermissionDto
    ) {
        const userId = request.user?.id;
        if (!userId) {
            throw new UnauthorizedException('User ID not found in token');
        }
        return await firstValueFrom(
            this.authClient.send('permissions.create', {
                ...createPermissionDto,
                userId
            })
        );
    }

    @Get('permissions')
    @UseGuards(JwtAuthGuard)
    async findAllPermissions(@Req() request: any) {
        const userId = request.user?.id;
        if (!userId) {
            throw new UnauthorizedException('User ID not found in token');
        }
        return await firstValueFrom(
            this.authClient.send('permissions.findAll', { userId })
        );
    }

    @Get('permissions/:id')
    @UseGuards(JwtAuthGuard)
    async findOnePermission(@Req() request: any, @Param('id') id: string) {
        const userId = request.user?.id;
        if (!userId) {
            throw new UnauthorizedException('User ID not found in token');
        }
        return await firstValueFrom(
            this.authClient.send('permissions.findOne', { id, userId })
        );
    }

    @Patch('permissions/:id')
    @UseGuards(JwtAuthGuard)
    async updatePermission(
        @Req() request: any,
        @Param('id') id: string,
        @Body() updatePermissionDto: UpdatePermissionDto
    ) {
        const userId = request.user?.id;
        if (!userId) {
            throw new UnauthorizedException('User ID not found in token');
        }
        return await firstValueFrom(
            this.authClient.send('permissions.update', {
                id,
                userId,
                data: updatePermissionDto
            })
        );
    }

    @Delete('permissions/:id')
    @UseGuards(JwtAuthGuard)
    async deletePermission(@Req() request: any, @Param('id') id: string) {
        const userId = request.user?.id;
        if (!userId) {
            throw new UnauthorizedException('User ID not found in token');
        }
        return await firstValueFrom(
            this.authClient.send('permissions.delete', { id, userId })
        );
    }

    // Group Endpoints
    @Post('groups')
    @UseGuards(JwtAuthGuard) // Only authenticated users can create groups
    async createGroup(
        @Req() request: any,
        @Body() createGroupDto: CreateGroupDto
    ) {
        const userId = request.user?.id;
        if (!userId) {
            throw new UnauthorizedException('User ID not found in token');
        }
        return await firstValueFrom(
            this.authClient.send('groups.create', { ...createGroupDto, userId })
        );
    }

    @Get('groups')
    @UseGuards(JwtAuthGuard)
    async findAllGroups(@Req() request: any) {
        const userId = request.user?.id;
        if (!userId) {
            throw new UnauthorizedException('User ID not found in token');
        }
        return await firstValueFrom(
            this.authClient.send('groups.findAll', { userId })
        );
    }

    @Get('groups/:id')
    @UseGuards(JwtAuthGuard)
    async findOneGroup(@Req() request: any, @Param('id') id: string) {
        const userId = request.user?.id;
        if (!userId) {
            throw new UnauthorizedException('User ID not found in token');
        }
        return await firstValueFrom(
            this.authClient.send('groups.findOne', { id, userId })
        );
    }

    @Patch('groups/:id')
    @UseGuards(JwtAuthGuard)
    async updateGroup(
        @Req() request: any,
        @Param('id') id: string,
        @Body() updateGroupDto: UpdateGroupDto
    ) {
        const userId = request.user?.id;
        if (!userId) {
            throw new UnauthorizedException('User ID not found in token');
        }
        return await firstValueFrom(
            this.authClient.send('groups.update', {
                id,
                userId,
                data: updateGroupDto
            })
        );
    }

    @Delete('groups/:id')
    @UseGuards(JwtAuthGuard)
    async deleteGroup(@Req() request: any, @Param('id') id: string) {
        const userId = request.user?.id;
        if (!userId) {
            throw new UnauthorizedException('User ID not found in token');
        }
        return await firstValueFrom(
            this.authClient.send('groups.delete', { id, userId })
        );
    }

    // Department Endpoints
    @Post('departments')
    @UseGuards(JwtAuthGuard) // Only authenticated users can create departments
    async createDepartment(
        @Req() request: any,
        @Body() createDepartmentDto: CreateDepartmentDto
    ) {
        const userId = request.user?.id;
        if (!userId) {
            throw new UnauthorizedException('User ID not found in token');
        }
        return await firstValueFrom(
            this.authClient.send('departments.create', {
                userId,
                data: createDepartmentDto
            })
        );
    }

    @Get('departments')
    @UseGuards(JwtAuthGuard)
    async findAllDepartments(@Req() request: any) {
        const userId = request.user?.id;
        if (!userId) {
            throw new UnauthorizedException('User ID not found in token');
        }
        return await firstValueFrom(
            this.authClient.send('departments.findAll', { userId }) // Corrected: Wrap userId in an object
        );
    }

    @Get('departments/:id')
    @UseGuards(JwtAuthGuard)
    async findOneDepartment(@Req() request: any, @Param('id') id: string) {
        const userId = request.user?.id;
        if (!userId) {
            throw new UnauthorizedException('User ID not found in token');
        }
        return await firstValueFrom(
            this.authClient.send('departments.findOne', { id, userId })
        );
    }

    @Patch('departments/:id')
    @UseGuards(JwtAuthGuard)
    async updateDepartment(
        @Req() request: any,
        @Param('id') id: string,
        @Body() updateDepartmentDto: UpdateDepartmentDto
    ) {
        const userId = request.user?.id;
        if (!userId) {
            throw new UnauthorizedException('User ID not found in token');
        }
        return await firstValueFrom(
            this.authClient.send('departments.update', {
                id,
                userId,
                data: updateDepartmentDto
            })
        );
    }

    @Patch('departments/:id/status')
    @UseGuards(JwtAuthGuard)
    async updateDepartmentStatus(
        @Req() request: any,
        @Param('id') id: string,
        @Body() statusDto: { status: DepartmentStatus }
    ) {
        const userId = request.user?.id;
        if (!userId) {
            throw new UnauthorizedException('User ID not found in token');
        }
        return await firstValueFrom(
            this.authClient.send('departments.updateStatus', {
                id,
                userId,
                status: statusDto.status
            })
        );
    }

    @Delete('departments/:id')
    @UseGuards(JwtAuthGuard)
    async deleteDepartment(@Req() request: any, @Param('id') id: string) {
        const userId = request.user?.id;
        if (!userId) {
            throw new UnauthorizedException('User ID not found in token');
        }
        return await firstValueFrom(
            this.authClient.send('departments.delete', { id, userId })
        );
    }
    @Post('designations')
    @UseGuards(JwtAuthGuard)
    async createDesignation(
        @Req() request: any,
        @Body() createDesignationRequestDto: CreateDesignationRequestDto
    ) {
        const userId = request.user?.id;
        console.log('👉 userId from token:', userId, 'Type:', typeof userId);

        if (!userId) {
            throw new UnauthorizedException('User ID not found in token');
        }

        // Combine userId from token with request body
        const payload = {
            userId,
            ...createDesignationRequestDto
        };

        return await firstValueFrom(
            this.authClient.send('designations.create', payload)
        );
    }

    @Get('designations')
    @UseGuards(JwtAuthGuard)
    async findAllDesignations(@Req() request: any) {
        const userId = request.user?.id;
        if (!userId) {
            throw new UnauthorizedException('User ID not found in token');
        }
        return await firstValueFrom(
            this.authClient.send('designations.findAll', { userId })
        );
    }

    @Get('designations/:id')
    @UseGuards(JwtAuthGuard)
    async findOneDesignation(@Req() request: any, @Param('id') id: string) {
        const userId = request.user?.id;
        if (!userId) {
            throw new UnauthorizedException('User ID not found in token');
        }
        return await firstValueFrom(
            this.authClient.send('designations.findOne', { id, userId })
        );
    }

    @Patch('designations/:id')
    @UseGuards(JwtAuthGuard)
    async updateDesignation(
        @Req() request: any,
        @Param('id') id: string,
        @Body() updateDesignationDto: UpdateDesignationDto
    ) {
        const userId = request.user?.id;
        if (!userId) {
            throw new UnauthorizedException('User ID not found in token');
        }
        return await firstValueFrom(
            this.authClient.send('designations.update', {
                id,
                userId,
                data: updateDesignationDto
            })
        );
    }

    @Delete('designations/:id')
    @UseGuards(JwtAuthGuard)
    async deleteDesignation(@Req() request: any, @Param('id') id: string) {
        const userId = request.user?.id;
        if (!userId) {
            throw new UnauthorizedException('User ID not found in token');
        }
        return await firstValueFrom(
            this.authClient.send('designations.delete', { id, userId })
        );
    }

    @Get('designations/:id/members')
    @UseGuards(JwtAuthGuard)
    async getDesignationMembers(@Req() request: any, @Param('id') id: string) {
        const userId = request.user?.id;
        if (!userId) {
            throw new UnauthorizedException('User ID not found in token');
        }
        return await firstValueFrom(
            this.authClient.send('designations.getMembers', { id, userId })
        );
    }

    @Get('designations/status/:status')
    @UseGuards(JwtAuthGuard)
    async findDesignationsByStatus(
        @Req() request: any,
        @Param('status') status: string
    ) {
        const userId = request.user?.id;
        if (!userId) {
            throw new UnauthorizedException('User ID not found in token');
        }
        return await firstValueFrom(
            this.authClient.send('designations.findByStatus', {
                userId,
                status
            })
        );
    }

    @Patch('designations/:id/toggle-status')
    @UseGuards(JwtAuthGuard)
    async toggleDesignationStatus(
        @Req() request: any,
        @Param('id') id: string
    ) {
        const userId = request.user?.id;
        if (!userId) {
            throw new UnauthorizedException('User ID not found in token');
        }
        return await firstValueFrom(
            this.authClient.send('designations.toggleStatus', { id, userId })
        );
    }
}