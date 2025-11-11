# Discord Server Setup Bot

A Discord bot that automatically sets up server structure including categories, channels, and roles with proper permissions using a configuration file.

## Features

- 🎯 Create roles with custom permissions and colors
- 📁 Create categories with permission overrides
- 💬 Create text, voice, announcement, and forum channels
- 🔐 Apply granular permissions to channels and categories
- ⚙️ Configurable via JSON file
- 🚀 Easy-to-use slash command interface

## Prerequisites

- Node.js 18+ installed
- A Discord bot token (get one from [Discord Developer Portal](https://discord.com/developers/applications))
- Administrator permissions in the Discord server where you want to use the bot

## Installation

1. Clone or download this repository

2. Install dependencies:
```bash
npm install
```

3. Copy `env.example` to `.env` and fill in your bot credentials:
```bash
cp env.example .env
```

Then edit `.env` with your bot token and client ID:
```env
DISCORD_TOKEN=your_bot_token_here
DISCORD_CLIENT_ID=your_client_id_here
DISCORD_GUILD_ID=your_guild_id_here  # Optional, for faster command registration
```

4. Build the project:
```bash
npm run build
```

## Usage

### Starting the Bot

```bash
npm start
```

Or for development with auto-reload:
```bash
npm run dev
```

### Using the Bot

1. Invite the bot to your server with the following permissions:
   - Manage Roles
   - Manage Channels
   - Administrator (recommended)

2. Use the slash command `/setup-server` in your server

3. Optionally provide a custom config path: `/setup-server config:path/to/config.json`

4. The bot will create all roles, categories, and channels as defined in the configuration

## Configuration File Format

The bot uses a JSON configuration file located at `config/server-template.json` by default. You can create custom config files and reference them when running the command.

### Configuration Structure

```json
{
  "roles": [
    {
      "name": "Role Name",
      "color": "#FF0000",
      "hoist": true,
      "mentionable": true,
      "permissions": ["Administrator", "ManageChannels"],
      "position": 10
    }
  ],
  "categories": [
    {
      "name": "Category Name",
      "channels": [
        {
          "name": "channel-name",
          "type": "text",
          "topic": "Channel description",
          "permissions": [
            {
              "roleName": "Role Name",
              "permissions": {
                "allow": ["ViewChannel", "SendMessages"],
                "deny": []
              }
            }
          ]
        }
      ],
      "permissions": [
        {
          "roleName": "Role Name",
          "permissions": {
            "allow": ["ViewChannel"],
            "deny": []
          }
        }
      ]
    }
  ],
  "channels": [
    {
      "name": "standalone-channel",
      "type": "text",
      "permissions": []
    }
  ]
}
```

### Role Configuration

- `name` (required): Role name
- `color` (optional): Hex color code (e.g., "#FF0000")
- `hoist` (optional): Whether to display role members separately (default: false)
- `mentionable` (optional): Whether the role can be mentioned (default: false)
- `permissions` (optional): Array of permission strings (e.g., ["Administrator", "ManageChannels"])
- `position` (optional): Role position in hierarchy (higher number = higher position)

### Channel Configuration

- `name` (required): Channel name
- `type` (optional): Channel type - "text", "voice", "announcement", or "forum" (default: "text")
- `topic` (optional): Channel topic/description
- `nsfw` (optional): Whether channel is NSFW (for text channels)
- `bitrate` (optional): Bitrate for voice channels (in bits per second)
- `userLimit` (optional): User limit for voice channels
- `permissions` (optional): Array of permission overrides

### Permission Configuration

Permissions can be applied to:
- Categories (affects all channels in the category)
- Individual channels

Each permission override can target:
- `roleName`: Apply to a role by name
- `roleId`: Apply to a role by ID
- `userId`: Apply to a specific user by ID

Permission values:
- `allow`: Array of permissions to allow (e.g., ["ViewChannel", "SendMessages"])
- `deny`: Array of permissions to deny

### Available Permissions

Common permissions include:
- `ViewChannel` - View the channel
- `SendMessages` - Send messages
- `ReadMessageHistory` - Read message history
- `ManageMessages` - Delete messages
- `Connect` - Connect to voice channel
- `Speak` - Speak in voice channel
- `Administrator` - Full administrator access
- `ManageChannels` - Manage channels
- `ManageRoles` - Manage roles
- `KickMembers` - Kick members
- `BanMembers` - Ban members

See the [Discord.js documentation](https://discord.js.org/#/docs/discord.js/main/class/PermissionFlagsBits) for a complete list.

## Default Configuration

The default `config/server-template.json` includes:
- **Roles**: Admin, Moderator, Member
- **Categories**: 
  - General (welcome, general, announcements)
  - Voice Channels (General, Gaming)
  - Administration (admin-only, logs)
- **Standalone Channels**: rules

## Troubleshooting

### Bot doesn't respond to commands
- Make sure the bot is online and has been invited to the server
- Check that slash commands are registered (they may take up to 1 hour for global commands)
- Use `DISCORD_GUILD_ID` in `.env` for faster command registration during development

### Permission errors
- Ensure the bot has Administrator permissions or the necessary permissions to create roles and channels
- Check that your bot role is positioned above roles it needs to manage

### Rate limiting
- The bot includes delays between operations to avoid rate limits
- If you encounter rate limits, wait a few minutes and try again

## Development

### Project Structure

```
├── src/
│   ├── commands/
│   │   └── setup-server.ts    # Main setup command
│   ├── types/
│   │   └── config.ts           # TypeScript interfaces
│   ├── utils/
│   │   ├── config-loader.ts    # Config file loader
│   │   └── permissions.ts      # Permission utilities
│   └── index.ts                # Bot entry point
├── config/
│   └── server-template.json    # Default configuration
├── package.json
├── tsconfig.json
└── README.md
```

### Building

```bash
npm run build
```

### Running in Development

```bash
npm run dev
```

## License

MIT

## Contributing

Feel free to submit issues and enhancement requests!

