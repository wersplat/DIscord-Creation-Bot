import {
  ChatInputCommandInteraction,
  Guild,
  Role,
  CategoryChannel,
  TextChannel,
  VoiceChannel,
  ChannelType,
  PermissionFlagsBits,
  MessageFlags,
} from 'discord.js';
import { ServerConfig, RoleConfig, CategoryConfig, ChannelConfig } from '../types/config';
import { loadConfig } from '../utils/config-loader';
import {
  parsePermissions,
  convertChannelPermission,
  resolveRole,
} from '../utils/permissions';

export async function executeSetupServer(
  interaction: ChatInputCommandInteraction,
  configPath?: string,
  clearExisting: boolean = false
) {
  const guild = interaction.guild;
  if (!guild) {
    return interaction.reply({
      content: 'This command can only be used in a server!',
      flags: MessageFlags.Ephemeral,
    });
  }

  // Check if user has administrator permissions
  if (!interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)) {
    return interaction.reply({
      content: 'You need Administrator permissions to use this command!',
      flags: MessageFlags.Ephemeral,
    });
  }

  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  try {
    // Load configuration
    const config = loadConfig(configPath);

    const createdRoles: Map<string, Role> = new Map();
    const createdCategories: Map<string, CategoryChannel> = new Map();

    // Step 0: Clear existing channels and categories if requested
    if (clearExisting) {
      await interaction.editReply({
        content: 'Clearing existing channels and categories...',
      });

      // Delete all channels (this includes categories and all channel types)
      const channelsToDelete = Array.from(guild.channels.cache.values());

      for (const channel of channelsToDelete) {
        try {
          await channel.delete('Clearing for server setup');
          await new Promise(resolve => setTimeout(resolve, 500)); // Rate limit protection
        } catch (error: any) {
          console.error(`Failed to delete channel ${channel.name}:`, error);
          await interaction.followUp({
            content: `⚠️ Failed to delete channel "${channel.name}": ${error.message}`,
            flags: MessageFlags.Ephemeral,
          });
        }
      }

      await interaction.editReply({
        content: 'Cleared existing channels and categories. Creating new structure...',
      });
    }

    // Step 1: Create roles
    if (config.roles && config.roles.length > 0) {
      await interaction.editReply({
        content: 'Creating roles...',
      });

      // Sort roles by position (highest first)
      const sortedRoles = [...config.roles].sort((a, b) => (b.position || 0) - (a.position || 0));

      for (const roleConfig of sortedRoles) {
        try {
          // Check if role already exists
          const existingRole = guild.roles.cache.find(r => r.name === roleConfig.name);
          if (existingRole) {
            createdRoles.set(roleConfig.name, existingRole);
            continue;
          }
          
          const role = await createRole(guild, roleConfig);
          createdRoles.set(roleConfig.name, role);
          // Small delay to avoid rate limits
          await new Promise(resolve => setTimeout(resolve, 500));
        } catch (error: any) {
          console.error(`Failed to create role ${roleConfig.name}:`, error);
          await interaction.followUp({
            content: `⚠️ Failed to create role "${roleConfig.name}": ${error.message}`,
            flags: MessageFlags.Ephemeral,
          });
        }
      }
    }

    // Step 2: Create categories
    if (config.categories && config.categories.length > 0) {
      await interaction.editReply({
        content: 'Creating categories...',
      });

      for (const categoryConfig of config.categories) {
        try {
          // Check if category already exists
          const existingCategory = guild.channels.cache.find(
            c => c.type === ChannelType.GuildCategory && c.name === categoryConfig.name
          ) as CategoryChannel | undefined;
          
          if (existingCategory) {
            createdCategories.set(categoryConfig.name, existingCategory);
            continue;
          }
          
          const category = await createCategory(guild, categoryConfig, createdRoles);
          createdCategories.set(categoryConfig.name, category);
          // Small delay to avoid rate limits
          await new Promise(resolve => setTimeout(resolve, 500));
        } catch (error: any) {
          console.error(`Failed to create category ${categoryConfig.name}:`, error);
          await interaction.followUp({
            content: `⚠️ Failed to create category "${categoryConfig.name}": ${error.message}`,
            flags: MessageFlags.Ephemeral,
          });
        }
      }
    }

    // Step 3: Create channels in categories
    if (config.categories) {
      await interaction.editReply({
        content: 'Creating channels in categories...',
      });

      for (const categoryConfig of config.categories) {
        const category = createdCategories.get(categoryConfig.name);
        if (category && categoryConfig.channels) {
          for (const channelConfig of categoryConfig.channels) {
            try {
              // Check if channel already exists
              const existingChannel = guild.channels.cache.find(
                c => c.name === channelConfig.name
              );
              if (existingChannel) {
                continue;
              }
              
              await createChannel(guild, channelConfig, category, createdRoles);
              // Small delay to avoid rate limits
              await new Promise(resolve => setTimeout(resolve, 500));
            } catch (error: any) {
              console.error(`Failed to create channel ${channelConfig.name}:`, error);
              await interaction.followUp({
                content: `⚠️ Failed to create channel "${channelConfig.name}": ${error.message}`,
                flags: MessageFlags.Ephemeral,
              });
            }
          }
        }
      }
    }

    // Step 4: Create standalone channels (not in categories)
    if (config.channels && config.channels.length > 0) {
      await interaction.editReply({
        content: 'Creating standalone channels...',
      });

      for (const channelConfig of config.channels) {
        try {
          // Check if channel already exists
          const existingChannel = guild.channels.cache.find(
            c => c.name === channelConfig.name
          );
          if (existingChannel) {
            continue;
          }
          
          await createChannel(guild, channelConfig, undefined, createdRoles);
          // Small delay to avoid rate limits
          await new Promise(resolve => setTimeout(resolve, 500));
        } catch (error: any) {
          console.error(`Failed to create channel ${channelConfig.name}:`, error);
          await interaction.followUp({
            content: `⚠️ Failed to create channel "${channelConfig.name}": ${error.message}`,
            ephemeral: true,
          });
        }
      }
    }

    await interaction.editReply({
      content: '✅ Server setup completed successfully!',
    });
  } catch (error: any) {
    console.error('Setup error:', error);
    await interaction.editReply({
      content: `❌ Setup failed: ${error.message}`,
    });
  }
}

async function createRole(guild: Guild, roleConfig: RoleConfig): Promise<Role> {
  const roleData: any = {
    name: roleConfig.name,
    hoist: roleConfig.hoist ?? false,
    mentionable: roleConfig.mentionable ?? false,
  };

  if (roleConfig.color) {
    roleData.colors = roleConfig.color;
  }

  if (roleConfig.permissions && roleConfig.permissions.length > 0) {
    roleData.permissions = parsePermissions(roleConfig.permissions);
  }

  const role = await guild.roles.create(roleData);

  // Set position if specified
  if (roleConfig.position !== undefined) {
    try {
      await role.setPosition(roleConfig.position);
    } catch (error) {
      console.warn(`Could not set position for role ${roleConfig.name}:`, error);
    }
  }

  return role;
}

async function createCategory(
  guild: Guild,
  categoryConfig: CategoryConfig,
  createdRoles: Map<string, Role>
): Promise<CategoryChannel> {
  const permissionOverwrites: Array<{ id: string; type: number; allow: bigint; deny: bigint }> = [];

  if (categoryConfig.permissions) {
    for (const perm of categoryConfig.permissions) {
      const overwrite = await convertChannelPermission(guild, perm);
      if (overwrite) {
        permissionOverwrites.push(overwrite);
      }
    }
  }

  const category = await guild.channels.create({
    name: categoryConfig.name,
    type: ChannelType.GuildCategory,
    permissionOverwrites: permissionOverwrites,
  });

  return category as CategoryChannel;
}

async function createChannel(
  guild: Guild,
  channelConfig: ChannelConfig,
  parent: CategoryChannel | undefined,
  createdRoles: Map<string, Role>
): Promise<TextChannel | VoiceChannel> {
  const channelType = channelConfig.type || 'text';
  const permissionOverwrites: Array<{ id: string; type: number; allow: bigint; deny: bigint }> = [];

  if (channelConfig.permissions) {
    for (const perm of channelConfig.permissions) {
      const overwrite = await convertChannelPermission(guild, perm);
      if (overwrite) {
        permissionOverwrites.push(overwrite);
      }
    }
  }

  // Announcement channels cannot be created inside categories
  // If an announcement channel has a parent, create it as standalone
  const isAnnouncement = channelType === 'announcement';
  const shouldBeStandalone = isAnnouncement && parent !== undefined;

  const channelData: any = {
    name: channelConfig.name,
    permissionOverwrites: permissionOverwrites,
  };

  // Only set parent if it's not an announcement channel or if it doesn't have a parent
  if (!shouldBeStandalone && parent) {
    channelData.parent = parent.id;
  }

  if (channelType === 'text' || channelType === 'announcement') {
    if (channelConfig.topic) {
      channelData.topic = channelConfig.topic;
    }
    if (channelConfig.nsfw !== undefined) {
      channelData.nsfw = channelConfig.nsfw;
    }
    channelData.type =
      channelType === 'announcement'
        ? ChannelType.GuildAnnouncement
        : ChannelType.GuildText;
  } else if (channelType === 'voice') {
    if (channelConfig.bitrate) {
      channelData.bitrate = channelConfig.bitrate;
    }
    if (channelConfig.userLimit !== undefined) {
      channelData.userLimit = channelConfig.userLimit;
    }
    channelData.type = ChannelType.GuildVoice;
  } else if (channelType === 'forum') {
    if (channelConfig.topic) {
      channelData.topic = channelConfig.topic;
    }
    channelData.type = ChannelType.GuildForum;
  }

  const channel = await guild.channels.create(channelData);
  return channel as TextChannel | VoiceChannel;
}

