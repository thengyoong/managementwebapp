import { Controller, Get, Post, Delete, Body, Param, Query, UseGuards } from '@nestjs/common'
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger'
import { RolesService } from './roles.service'
import { CreateRoleDto } from './dto/create-role.dto'
import { AssignRoleDto } from './dto/assign-role.dto'
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard'
import { PermissionsGuard } from '../auth/guards/permissions.guard'
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator'
import { CurrentUser } from '../auth/decorators/current-user.decorator'
import { AuthUser } from '@fnb/shared'

@ApiTags('Roles & Permissions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller({ path: 'roles', version: '1' })
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Post()
  @RequirePermissions('roles:write')
  @ApiOperation({ summary: 'Create a role' })
  createRole(@Body() dto: CreateRoleDto) {
    return this.rolesService.createRole(dto)
  }

  @Get()
  @RequirePermissions('roles:read')
  @ApiOperation({ summary: 'List all roles' })
  findAllRoles(@Query('nation_id') nationId?: string) {
    return this.rolesService.findAllRoles(nationId)
  }

  @Get('permissions')
  @RequirePermissions('roles:read')
  @ApiOperation({ summary: 'List all available permissions' })
  findAllPermissions() {
    return this.rolesService.findAllPermissions()
  }

  @Post('assign')
  @RequirePermissions('roles:write')
  @ApiOperation({ summary: 'Assign role to user at a specific scope' })
  assignRole(@Body() dto: AssignRoleDto, @CurrentUser() user: AuthUser) {
    return this.rolesService.assignRole(dto, user.id)
  }

  @Delete('assignments/:id')
  @RequirePermissions('roles:write')
  @ApiOperation({ summary: 'Revoke a role assignment' })
  revokeRole(@Param('id') id: string) {
    return this.rolesService.revokeRole(id)
  }

  @Get('users/:userId/assignments')
  @RequirePermissions('roles:read')
  @ApiOperation({ summary: 'Get all role assignments for a user' })
  getUserAssignments(@Param('userId') userId: string) {
    return this.rolesService.getUserAssignments(userId)
  }
}
