import { Client, GatewayIntentBits, REST, Routes } from 'discord.js';
import { config } from 'dotenv';
import { executeSetupServer } from './commands/setup-server';

// Load environment variables
config();

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
  ],
});

// Register slash commands
const commands = [
  {
    name: 'setup-server',
    description: 'Set up the server with categories, channels, and roles',
    options: [
      {
        name: 'config',
        description: 'Path to custom config file (optional)',
        type: 3, // STRING
        required: false,
      },
      {
        name: 'clear',
        description: 'Clear existing channels and categories before creating new ones',
        type: 5, // BOOLEAN
        required: false,
      },
    ],
  },
];

async function registerCommands() {
  const token = process.env.DISCORD_TOKEN;
  const clientId = process.env.DISCORD_CLIENT_ID;
  const guildId = process.env.DISCORD_GUILD_ID;

  if (!token || !clientId) {
    console.error('Missing DISCORD_TOKEN or DISCORD_CLIENT_ID in .env file');
    return;
  }

  const rest = new REST({ version: '10' }).setToken(token);

  try {
    console.log('Started refreshing application (/) commands.');

    if (guildId) {
      // Register guild-specific commands (faster, for testing)
      await rest.put(Routes.applicationGuildCommands(clientId, guildId), {
        body: commands,
      });
      console.log(`Successfully registered ${commands.length} guild commands.`);
    } else {
      // Register global commands (takes up to 1 hour to propagate)
      await rest.put(Routes.applicationCommands(clientId), {
        body: commands,
      });
      console.log(`Successfully registered ${commands.length} global commands.`);
    }
  } catch (error) {
    console.error('Error registering commands:', error);
  }
}

client.once('ready', async () => {
  console.log(`Logged in as ${client.user?.tag}!`);
  await registerCommands();
});

client.on('interactionCreate', async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  if (interaction.commandName === 'setup-server') {
    const configPath = interaction.options.get('config')?.value as string | undefined;
    const clearExisting = interaction.options.get('clear')?.value as boolean | undefined ?? false;
    await executeSetupServer(interaction, configPath, clearExisting);
  }
});

// Error handling
client.on('error', (error) => {
  console.error('Discord client error:', error);
});

process.on('unhandledRejection', (error) => {
  console.error('Unhandled promise rejection:', error);
});

// Start the bot
const token = process.env.DISCORD_TOKEN;
if (!token) {
  console.error('DISCORD_TOKEN is not set in .env file');
  process.exit(1);
}

client.login(token);

