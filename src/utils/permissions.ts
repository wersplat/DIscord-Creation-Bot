import { PermissionFlagsBits, Role, GuildMember } from 'discord.js';
import { PermissionConfig, ChannelPermission } from '../types/config';

/**
 * Converts permission string names to Discord permission flags
 */
export function parsePermissionString(permission: string): bigint {
  const permissionMap: Record<string, bigint> = {
    'CreateInstantInvite': PermissionFlagsBits.CreateInstantInvite,
    'KickMembers': PermissionFlagsBits.KickMembers,
    'BanMembers': PermissionFlagsBits.BanMembers,
    'Administrator': PermissionFlagsBits.Administrator,
    'ManageChannels': PermissionFlagsBits.ManageChannels,
    'ManageGuild': PermissionFlagsBits.ManageGuild,
    'AddReactions': PermissionFlagsBits.AddReactions,
    'ViewAuditLog': PermissionFlagsBits.ViewAuditLog,
    'PrioritySpeaker': PermissionFlagsBits.PrioritySpeaker,
    'Stream': PermissionFlagsBits.Stream,
    'ViewChannel': PermissionFlagsBits.ViewChannel,
    'SendMessages': PermissionFlagsBits.SendMessages,
    'SendTTSMessages': PermissionFlagsBits.SendTTSMessages,
    'ManageMessages': PermissionFlagsBits.ManageMessages,
    'EmbedLinks': PermissionFlagsBits.EmbedLinks,
    'AttachFiles': PermissionFlagsBits.AttachFiles,
    'ReadMessageHistory': PermissionFlagsBits.ReadMessageHistory,
    'MentionEveryone': PermissionFlagsBits.MentionEveryone,
    'UseExternalEmojis': PermissionFlagsBits.UseExternalEmojis,
    'ViewGuildInsights': PermissionFlagsBits.ViewGuildInsights,
    'Connect': PermissionFlagsBits.Connect,
    'Speak': PermissionFlagsBits.Speak,
    'MuteMembers': PermissionFlagsBits.MuteMembers,
    'DeafenMembers': PermissionFlagsBits.DeafenMembers,
    'MoveMembers': PermissionFlagsBits.MoveMembers,
    'UseVAD': PermissionFlagsBits.UseVAD,
    'ChangeNickname': PermissionFlagsBits.ChangeNickname,
    'ManageNicknames': PermissionFlagsBits.ManageNicknames,
    'ManageRoles': PermissionFlagsBits.ManageRoles,
    'ManageWebhooks': PermissionFlagsBits.ManageWebhooks,
    'ManageGuildExpressions': PermissionFlagsBits.ManageGuildExpressions,
    'UseApplicationCommands': PermissionFlagsBits.UseApplicationCommands,
    'RequestToSpeak': PermissionFlagsBits.RequestToSpeak,
    'ManageEvents': PermissionFlagsBits.ManageEvents,
    'ManageThreads': PermissionFlagsBits.ManageThreads,
    'CreatePublicThreads': PermissionFlagsBits.CreatePublicThreads,
    'CreatePrivateThreads': PermissionFlagsBits.CreatePrivateThreads,
    'UseExternalStickers': PermissionFlagsBits.UseExternalStickers,
    'SendMessagesInThreads': PermissionFlagsBits.SendMessagesInThreads,
    'UseEmbeddedActivities': PermissionFlagsBits.UseEmbeddedActivities,
    'ModerateMembers': PermissionFlagsBits.ModerateMembers,
    'ViewCreatorMonetizationAnalytics': PermissionFlagsBits.ViewCreatorMonetizationAnalytics,
    'UseSoundboard': PermissionFlagsBits.UseSoundboard,
    'UseExternalSounds': PermissionFlagsBits.UseExternalSounds,
    'SendVoiceMessages': PermissionFlagsBits.SendVoiceMessages,
  };

  return permissionMap[permission] || 0n;
}

/**
 * Converts permission strings array to Discord permission flags
 */
export function parsePermissions(permissions: string[]): bigint {
  let result = 0n;
  for (const permission of permissions) {
    result |= parsePermissionString(permission);
  }
  return result;
}

/**
 * Converts PermissionConfig to allow/deny bigints
 */
export function convertPermissionConfig(config: PermissionConfig): { allow: bigint; deny: bigint } {
  const allow = config.allow ? parsePermissions(config.allow) : 0n;
  const deny = config.deny ? parsePermissions(config.deny) : 0n;

  return {
    allow: allow,
    deny: deny,
  };
}

/**
 * Resolves a role by name or ID
 */
export async function resolveRole(
  guild: any,
  roleNameOrId?: string
): Promise<Role | null> {
  if (!roleNameOrId) return null;

  // Try to find by ID first
  try {
    const roleById = await guild.roles.fetch(roleNameOrId);
    if (roleById) return roleById;
  } catch {
    // Role not found by ID, try by name
  }

  // Find by name
  const roleByName = guild.roles.cache.find(
    (role: Role) => role.name === roleNameOrId
  );
  return roleByName || null;
}

/**
 * Resolves a user by ID
 */
export async function resolveUser(
  guild: any,
  userId?: string
): Promise<GuildMember | null> {
  if (!userId) return null;

  try {
    const member = await guild.members.fetch(userId);
    return member;
  } catch {
    return null;
  }
}

/**
 * Converts ChannelPermission to PermissionOverwriteOptions with target
 * Returns format: { id: string, type: number, allow: bigint, deny: bigint }
 */
export async function convertChannelPermission(
  guild: any,
  channelPermission: ChannelPermission
): Promise<{ id: string; type: number; allow: bigint; deny: bigint } | null> {
  let targetId: string | null = null;
  let targetType: number = 0; // 0 = role, 1 = member

  if (channelPermission.roleId) {
    const role = await resolveRole(guild, channelPermission.roleId);
    if (role) {
      targetId = role.id;
      targetType = 0; // Role
    }
  } else if (channelPermission.roleName) {
    const role = await resolveRole(guild, channelPermission.roleName);
    if (role) {
      targetId = role.id;
      targetType = 0; // Role
    }
  } else if (channelPermission.userId) {
    const member = await resolveUser(guild, channelPermission.userId);
    if (member) {
      targetId = member.id;
      targetType = 1; // Member
    }
  }

  if (!targetId) return null;

  const permissionConfig = convertPermissionConfig(channelPermission.permissions);

  return {
    id: targetId,
    type: targetType,
    allow: permissionConfig.allow,
    deny: permissionConfig.deny,
  };
}

