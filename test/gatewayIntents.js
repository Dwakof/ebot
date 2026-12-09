'use strict';

const Assert = require('node:assert/strict');
const { test } = require('node:test');
const { GatewayIntentBits } = require('discord.js');

const GatewayIntents = require('../src/core/gatewayIntents');

const modules = ['ai', 'ascii', 'currency', 'history', 'karma', 'meme', 'mimic', 'tools', 'voice', 'weather'];
const only = (...enabled) => modules.filter((name) => !enabled.includes(name));
const selected = (enabled, cacheWarmup) => new Set(GatewayIntents({ disabledModules : only(...enabled), cacheWarmup }));

test('default configuration preserves the existing gateway capabilities without duplicates', () => {

    const intents = GatewayIntents();

    Assert.equal(intents.length, new Set(intents).size);
    Assert.deepEqual(new Set(intents), new Set([
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.GuildMessageReactions,
        GatewayIntentBits.GuildExpressions,
        GatewayIntentBits.GuildVoiceStates,
        GatewayIntentBits.MessageContent
    ]));
});

test('voice-only configuration does not request either privileged intent', () => {

    Assert.deepEqual(selected(['voice']), new Set([GatewayIntentBits.Guilds, GatewayIntentBits.GuildVoiceStates]));
});

test('the client initializes with module intents before logging in', async () => {

    const Client = require('../src/core/client');

    const client = new Client({
        core : {
            disabledModules : only('voice'),
            discord : { ownerID : [], token : 'test-token' },
            logger : { level : 'silent' },
            sentry : { dsn : '' }
        }
    });

    await client.initialize();

    Assert.deepEqual(new Set(client.options.intents.toArray()), new Set(['Guilds', 'GuildVoiceStates']));

    await client.destroy();
});

test('disabling all modules leaves only guild lifecycle events', () => {

    Assert.deepEqual(selected([]), new Set([GatewayIntentBits.Guilds]));
});

test('slash-command-only modules do not request message or member events', () => {

    Assert.deepEqual(selected(['ai', 'currency', 'weather']), new Set([GatewayIntentBits.Guilds]));
});

test('every module with prefix commands or message processing retains message content', () => {

    for (const name of ['ascii', 'history', 'karma', 'meme', 'mimic', 'tools']) {

        Assert.ok(selected([name]).has(GatewayIntentBits.GuildMessages), name);
        Assert.ok(selected([name]).has(GatewayIntentBits.MessageContent), name);
    }
});

test('reaction listeners retain reaction events', () => {

    for (const name of ['history', 'karma', 'mimic']) {

        Assert.ok(selected([name]).has(GatewayIntentBits.GuildMessageReactions), name);
    }

    Assert.equal(selected(['voice', 'ascii', 'meme', 'tools']).has(GatewayIntentBits.GuildMessageReactions), false);
});

test('karma name queries and mimic guild builds retain the members intent', () => {

    for (const name of ['karma', 'mimic']) {

        Assert.ok(selected([name]).has(GatewayIntentBits.GuildMembers), name);
    }

    Assert.equal(selected(['voice', 'history', 'tools']).has(GatewayIntentBits.GuildMembers), false);
});

test('guild cache warmup requires members independently of enabled modules', () => {

    Assert.deepEqual(selected(['voice'], { guilds : ['123'] }), new Set([
        GatewayIntentBits.Guilds, GatewayIntentBits.GuildVoiceStates, GatewayIntentBits.GuildMembers
    ]));
    Assert.deepEqual(selected(['voice'], { guilds : [], users : ['123'] }), selected(['voice']));
});

test('selection neither mutates configuration nor retains intents from earlier calls', () => {

    const disabledModules = Object.freeze(only('voice'));
    const cacheWarmup = Object.freeze({ guilds : Object.freeze([]) });
    const settings = Object.freeze({ disabledModules, cacheWarmup });
    const first = GatewayIntents(settings);

    first.push(GatewayIntentBits.MessageContent);
    Assert.deepEqual(new Set(GatewayIntents(settings)), selected(['voice']));
});
