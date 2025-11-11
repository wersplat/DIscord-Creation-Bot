export interface PermissionConfig {
  allow?: string[];
  deny?: string[];
}

export interface ChannelPermission {
  roleId?: string;
  roleName?: string;
  userId?: string;
  permissions: PermissionConfig;
}

export interface ChannelConfig {
  name: string;
  type?: 'text' | 'voice' | 'category' | 'announcement' | 'forum';
  topic?: string;
  permissions?: ChannelPermission[];
  nsfw?: boolean;
  bitrate?: number;
  userLimit?: number;
}

export interface CategoryConfig {
  name: string;
  channels?: ChannelConfig[];
  permissions?: ChannelPermission[];
}

export interface RoleConfig {
  name: string;
  color?: string;
  hoist?: boolean;
  mentionable?: boolean;
  permissions?: string[];
  position?: number;
}

export interface ServerConfig {
  roles?: RoleConfig[];
  categories?: CategoryConfig[];
  channels?: ChannelConfig[];
  globalPermissions?: ChannelPermission[];
}

