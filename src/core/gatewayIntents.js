'use strict';

const { GatewayIntentBits } = require('discord.js');

const messageIntents = [GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent];
const reactionIntents = [...messageIntents, GatewayIntentBits.GuildMessageReactions, GatewayIntentBits.GuildExpressions];

// Prefix commands need message content as well as modules that process messages.
const moduleIntents = {
    ascii   : messageIntents,
    history : reactionIntents,
    karma   : [...reactionIntents, GatewayIntentBits.GuildMembers],
    meme    : messageIntents,
    mimic   : [...reactionIntents, GatewayIntentBits.GuildMembers],
    tools   : [...messageIntents, GatewayIntentBits.GuildExpressions],
    voice   : [GatewayIntentBits.GuildVoiceStates]
};

module.exports = ({ disabledModules = [], cacheWarmup = {} } = {}) => {

    const intents = Object.entries(moduleIntents)
        .filter(([name]) => !disabledModules.includes(name))
        .flatMap(([, required]) => required);

    // Both karma's name lookup and mimic's build use gateway member requests.
    // Explicit cache warmup also fetches the complete guild member list.
    if (cacheWarmup.guilds?.length > 0) {

        intents.push(GatewayIntentBits.GuildMembers);
    }

    return [...new Set([GatewayIntentBits.Guilds, ...intents])];
};
