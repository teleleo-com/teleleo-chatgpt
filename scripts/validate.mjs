#!/usr/bin/env node
// Checks the plugin package against the Agent Plugins 1.0.0 schemas (vendored in schemas/) and the
// rules of the OpenAI plugin submission (https://developers.openai.com/plugins/deploy/submission).
//
// Usage: node scripts/validate.mjs [plugin-root]
//
// Without an argument it checks this repository, including package.json and CHANGELOG.md. With a
// folder, such as an extracted upload ZIP, it checks only the plugin files in it.

import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import { parse as parseYaml } from 'yaml';

const repository = fileURLToPath(new URL('..', import.meta.url));
const root = path.resolve(process.argv[2] ?? repository);

// The tools that https://mcp.teleleo.com/mcp returns in tools/list.
const READ_TOOLS = [
  'teleleo_list_modems',
  'teleleo_get_modem',
  'teleleo_get_modem_network_info',
  'teleleo_list_modem_traffic_statistics',
  'teleleo_list_sms',
  'teleleo_list_modem_sms',
  'teleleo_get_sms',
  'teleleo_list_sms_threads',
  'teleleo_list_calls',
  'teleleo_get_call',
  'teleleo_get_call_transcript',
  'teleleo_list_contacts',
  'teleleo_get_contact',
  'teleleo_list_contact_groups',
  'teleleo_get_contact_group',
];
const WRITE_TOOLS = [
  'teleleo_send_sms',
  'teleleo_send_sms_to_contact',
  'teleleo_reply_to_sms',
  'teleleo_create_contact',
  'teleleo_update_contact',
];
const TOOLS = new Set([...READ_TOOLS, ...WRITE_TOOLS]);

const NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SEMVER =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\+([0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*))?$/;
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;
const IMAGE_TYPES = new Set(['.png', '.jpg', '.jpeg', '.webp', '.svg']);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const FORBIDDEN_KEYS = new Set([
  'test_credentials',
  'reviewer_instructions',
  'clientSecret',
  'client_secret',
]);

// Texts that people see in the plugin directory and the dashboard describe what the plugin does.
// Plugin guidelines 1.3 forbid advertising pricing, subscriptions, trials and promotions. The
// listing also leaves out one-time codes and bulk sending.
const LISTING_WORDING = [
  [
    /\b(prices?|pricing|subscriptions?|trials?|free|discounts?|promos?|promotions?|offers?)\b|[£$€]/i,
    'must not mention pricing, subscriptions, trials or promotions (plugin guidelines 1.3)',
  ],
  [
    /one-time|\bOTPs?\b|verification codes?|\bMFA\b|\b2FA\b/i,
    'must not mention one-time or verification codes',
  ],
  [/\bbulk\b|\bmass\b|\bcampaigns?\b|several (contacts|recipients)/i, 'must not mention bulk sending'],
];

const errors = [];
const fail = (where, message) => errors.push(`${where}: ${message}`);

function checkWording(where, value) {
  const texts = Array.isArray(value) ? value : [value];
  texts.forEach((text, i) => {
    if (typeof text !== 'string') return;
    const at = Array.isArray(value) ? `${where}[${i}]` : where;
    for (const [pattern, message] of LISTING_WORDING) {
      const match = text.match(pattern);
      if (match) fail(at, `${message}: "${match[0]}"`);
    }
  });
}

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const isText = (value) => typeof value === 'string' && value.trim().length > 0;

async function exists(relative) {
  try {
    return (await stat(path.join(root, relative))).isFile();
  } catch {
    return false;
  }
}

async function readJson(relative) {
  try {
    return JSON.parse(await readFile(path.join(root, relative), 'utf8'));
  } catch (error) {
    fail(relative, error.code === 'ENOENT' ? 'file is missing' : `not valid JSON: ${error.message}`);
    return undefined;
  }
}

function checkText(where, value, max, { required = true } = {}) {
  if (value === undefined && !required) return;
  if (!isText(value)) return fail(where, 'must be a non-empty string');
  if (value.length > max) fail(where, `is ${value.length} characters, the limit is ${max}`);
}

function checkUrl(where, value, { required = true, max = 2048 } = {}) {
  if (value === undefined && !required) return;
  let url;
  try {
    url = new URL(value);
  } catch {
    return fail(where, `is not a valid URL: ${JSON.stringify(value)}`);
  }
  if (url.protocol !== 'https:') fail(where, 'must use HTTPS');
  if (url.username || url.password) fail(where, 'must not contain credentials');
  if (value.length > max) fail(where, `is longer than ${max} characters`);
}

function checkKnownKeys(where, object, allowed) {
  for (const key of Object.keys(object)) {
    if (!allowed.includes(key)) fail(where, `unknown field "${key}"`);
  }
}

function findForbiddenKeys(file, value, at = '') {
  if (Array.isArray(value)) return value.forEach((item, i) => findForbiddenKeys(file, item, `${at}[${i}]`));
  if (!isObject(value)) return;
  for (const [key, child] of Object.entries(value)) {
    const field = at ? `${at}.${key}` : key;
    if (FORBIDDEN_KEYS.has(key)) {
      fail(`${file} ${field}`, 'must not be in the package; enter it in the OpenAI dashboard');
    }
    findForbiddenKeys(file, child, field);
  }
}

function luminance(hex) {
  const channel = (offset) => {
    const c = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

function contrast(a, b) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

function checkColor(where, value, background, { required = false } = {}) {
  if (value === undefined && !required) return;
  if (typeof value !== 'string' || !HEX_COLOR.test(value)) return fail(where, 'must be #RRGGBB');
  const ratio = contrast(value, background);
  if (ratio < 2)
    fail(where, `contrast against ${background} is ${ratio.toFixed(2)}:1, at least 2:1 is required`);
}

function checkRelativePath(where, value) {
  if (typeof value !== 'string' || !value.startsWith('./')) {
    fail(where, 'must be a relative path that starts with ./');
    return false;
  }
  if (value.split('/').includes('..')) {
    fail(where, 'must stay inside the plugin root');
    return false;
  }
  return true;
}

async function checkImage(where, value, { required = false } = {}) {
  if (value === undefined && !required) return;
  if (!checkRelativePath(where, value)) return;
  const extension = path.extname(value).toLowerCase();
  if (!IMAGE_TYPES.has(extension)) return fail(where, 'must be a PNG, JPEG, WebP or SVG file');
  if (!(await exists(value))) return fail(where, `${value} does not exist`);
  const bytes = await readFile(path.join(root, value));
  if (bytes.length > MAX_IMAGE_BYTES) fail(where, `${value} is larger than 5 MiB`);
  if (extension === '.png') {
    const signature = '89504e470d0a1a0a';
    if (bytes.subarray(0, 8).toString('hex') !== signature) return fail(where, `${value} is not a PNG file`);
    const width = bytes.readUInt32BE(16);
    const height = bytes.readUInt32BE(20);
    if (width !== height) fail(where, `${value} is ${width}×${height}, it must be square`);
    if (width < 48 || width > 4096) fail(where, `${value} is ${width} px wide, it must be 48 to 4096 px`);
  }
}

async function checkSchema(where, schemaFile, data) {
  const schema = JSON.parse(await readFile(path.join(repository, 'schemas', schemaFile), 'utf8'));
  const validate = new Ajv2020({ allErrors: true, strict: false }).compile(schema);
  if (validate(data)) return;
  // A failed oneOf also reports the errors of every branch it tried; keep only the oneOf error itself.
  const oneOfPaths = validate.errors.filter((e) => e.keyword === 'oneOf').map((e) => e.instancePath);
  const relevant = validate.errors.filter(
    (e) => e.keyword === 'oneOf' || !oneOfPaths.some((p) => e.instancePath.startsWith(p)),
  );
  const messages = new Set(relevant.map((e) => `schema: ${e.instancePath || '/'} ${e.message}`));
  for (const message of messages) fail(where, message);
}

async function checkManifest(manifest, serverCount) {
  const where = 'plugin.json';
  await checkSchema(where, 'plugin.schema.json', manifest);

  if (!NAME.test(manifest.name ?? '') || manifest.name.length > 64) {
    fail(`${where} name`, 'must be lowercase letters, numbers and single hyphens, at most 64 characters');
  }
  if (!SEMVER.test(manifest.version ?? '')) fail(`${where} version`, 'must be a semantic version');
  checkText(`${where} description`, manifest.description, 4000);
  checkWording(`${where} description`, manifest.description);
  if (!isObject(manifest.author)) fail(`${where} author`, 'is required');
  else {
    checkText(`${where} author.name`, manifest.author.name, 120);
    checkText(`${where} author.email`, manifest.author.email, 320, { required: false });
    checkUrl(`${where} author.url`, manifest.author.url, { required: false });
  }
  checkUrl(`${where} homepage`, manifest.homepage, { required: false });
  checkUrl(`${where} repository`, manifest.repository, { required: false });
  findForbiddenKeys(where, manifest);

  const openai = manifest.extensions?.['com.openai'];
  if (!isObject(openai)) return fail(`${where} extensions.com.openai`, 'is required');
  const base = `${where} extensions.com.openai`;
  checkKnownKeys(base, openai, ['interface', 'onboardingSkill', 'review', 'publication', 'apps', 'id']);

  const ui = openai.interface;
  if (!isObject(ui)) fail(`${base}.interface`, 'is required');
  else {
    const at = `${base}.interface`;
    checkKnownKeys(at, ui, [
      'displayName',
      'shortDescription',
      'longDescription',
      'developerName',
      'category',
      'capabilities',
      'websiteURL',
      'supportURL',
      'privacyPolicyURL',
      'termsOfServiceURL',
      'defaultPrompt',
      'brandColor',
      'brandColorDark',
      'logo',
      'logoDark',
      'composerIcon',
      'composerIconDark',
      'screenshots',
    ]);
    checkText(`${at}.displayName`, ui.displayName, 30);
    checkText(`${at}.shortDescription`, ui.shortDescription, 30);
    checkText(`${at}.longDescription`, ui.longDescription, 4000);
    checkText(`${at}.developerName`, ui.developerName, 80);
    checkText(`${at}.category`, ui.category, 80);
    for (const key of ['websiteURL', 'supportURL', 'privacyPolicyURL', 'termsOfServiceURL']) {
      checkUrl(`${at}.${key}`, ui[key], { max: 1024 });
    }
    if (ui.capabilities !== undefined) {
      if (!Array.isArray(ui.capabilities) || ui.capabilities.length > 20) {
        fail(`${at}.capabilities`, 'must be an array of at most 20 items');
      } else ui.capabilities.forEach((item, i) => checkText(`${at}.capabilities[${i}]`, item, 120));
    }
    if (ui.defaultPrompt !== undefined) {
      const prompts = typeof ui.defaultPrompt === 'string' ? [ui.defaultPrompt] : ui.defaultPrompt;
      if (!Array.isArray(prompts) || prompts.length > 3)
        fail(`${at}.defaultPrompt`, 'must hold at most 3 prompts');
      else {
        prompts.forEach((item, i) => {
          checkText(`${at}.defaultPrompt[${i}]`, item, 128);
          if (typeof item === 'string' && item.includes('@'))
            fail(`${at}.defaultPrompt[${i}]`, 'must not @mention');
        });
        if (new Set(prompts).size !== prompts.length) fail(`${at}.defaultPrompt`, 'prompts must be unique');
      }
    }
    for (const key of ['shortDescription', 'longDescription', 'capabilities', 'defaultPrompt']) {
      checkWording(`${at}.${key}`, ui[key]);
    }
    checkColor(`${at}.brandColor`, ui.brandColor, '#FFFFFF');
    checkColor(`${at}.brandColorDark`, ui.brandColorDark, '#212121');
    await checkImage(`${at}.logo`, ui.logo, { required: true });
    await checkImage(`${at}.composerIcon`, ui.composerIcon, { required: true });
    await checkImage(`${at}.logoDark`, ui.logoDark);
    await checkImage(`${at}.composerIconDark`, ui.composerIconDark);
  }

  if (openai.onboardingSkill !== undefined) {
    const at = `${base}.onboardingSkill`;
    if (checkRelativePath(at, openai.onboardingSkill)) {
      if (!/^\.\/skills\/[^/]+\/SKILL\.md$/.test(openai.onboardingSkill)) {
        fail(at, 'must point to skills/<name>/SKILL.md');
      } else if (!(await exists(openai.onboardingSkill)))
        fail(at, `${openai.onboardingSkill} does not exist`);
    }
  }

  const review = openai.review;
  if (review !== undefined) {
    const at = `${base}.review`;
    if (!isObject(review)) return fail(at, 'must be an object');
    checkKnownKeys(at, review, ['test_cases', 'demo_recording_url', 'commerce', 'commerce_description']);
    checkUrl(`${at}.demo_recording_url`, review.demo_recording_url, { required: false });
    if (review.commerce !== undefined && typeof review.commerce !== 'boolean')
      fail(`${at}.commerce`, 'must be a boolean');
    if (review.test_cases !== undefined) {
      if (serverCount !== 1) fail(`${at}.test_cases`, 'plugin-level test cases need exactly one MCP server');
      checkTestCases(`${at}.test_cases`, review.test_cases);
    }
  }

  const publication = openai.publication;
  if (publication !== undefined) {
    const at = `${base}.publication`;
    if (!isObject(publication)) return fail(at, 'must be an object');
    checkKnownKeys(at, publication, ['countries', 'release_notes', 'translations']);
    if (publication.release_notes !== undefined && publication.release_notes !== null) {
      checkText(`${at}.release_notes`, publication.release_notes, 4000);
      checkWording(`${at}.release_notes`, publication.release_notes);
    }
    if (publication.countries !== undefined) {
      if (!Array.isArray(publication.countries) || publication.countries.some((c) => !/^[A-Z]{2}$/.test(c))) {
        fail(`${at}.countries`, 'must be an array of uppercase two-letter country codes');
      }
    }
    if (publication.translations !== undefined) {
      if (!isObject(publication.translations))
        fail(`${at}.translations`, 'must be an object keyed by locale');
      else {
        for (const [locale, entry] of Object.entries(publication.translations)) {
          checkKnownKeys(`${at}.translations.${locale}`, entry, ['subtitle', 'description']);
          checkText(`${at}.translations.${locale}.subtitle`, entry.subtitle, 30, { required: false });
          checkText(`${at}.translations.${locale}.description`, entry.description, 4000, { required: false });
          checkWording(`${at}.translations.${locale}.subtitle`, entry.subtitle);
          checkWording(`${at}.translations.${locale}.description`, entry.description);
        }
      }
    }
  }
}

function checkTestCases(at, testCases) {
  if (!isObject(testCases)) return fail(at, 'must be an object');
  checkKnownKeys(at, testCases, ['positive', 'negative']);
  const { positive = [], negative = [] } = testCases;
  if (!Array.isArray(positive) || positive.length !== 5)
    fail(`${at}.positive`, 'MCP review needs exactly 5 cases');
  if (!Array.isArray(negative) || negative.length !== 3)
    fail(`${at}.negative`, 'MCP review needs exactly 3 cases');
  const optional = ['file_attachment_urls', 'expected_output_url'];
  for (const [kind, cases] of [
    ['positive', positive],
    ['negative', negative],
  ]) {
    if (!Array.isArray(cases)) continue;
    cases.forEach((testCase, i) => {
      const where = `${at}.${kind}[${i}]`;
      const required =
        kind === 'positive'
          ? ['description', 'prompt', 'tools_triggered', 'expected_behavior']
          : ['description', 'prompt'];
      checkKnownKeys(where, testCase, [
        ...required,
        ...(kind === 'positive' ? optional : ['tools_triggered', 'expected_behavior', ...optional]),
      ]);
      for (const key of required) checkText(`${where}.${key}`, testCase[key], 4000);
      if (typeof testCase.tools_triggered === 'string') {
        for (const tool of testCase.tools_triggered.split(',').map((t) => t.trim())) {
          if (!TOOLS.has(tool)) fail(`${where}.tools_triggered`, `unknown tool "${tool}"`);
        }
      }
    });
  }
}

function checkMcp(config) {
  const where = 'mcp.json';
  const servers = isObject(config.mcpServers) ? Object.entries(config.mcpServers) : [];
  if (servers.length !== 1)
    fail(`${where} mcpServers`, 'a plugin in the OpenAI directory has exactly one MCP server');
  for (const [name, server] of servers) {
    const at = `${where} mcpServers.${name}`;
    if (!isObject(server)) {
      fail(at, 'must be an object');
      continue;
    }
    checkKnownKeys(at, server, ['type', 'url', 'headers', 'extensions']);
    if (server.type !== 'streamable-http')
      fail(`${at}.type`, 'must be "streamable-http" for a public plugin');
    checkUrl(`${at}.url`, server.url);
    if (server.headers && Object.keys(server.headers).length > 0)
      fail(`${at}.headers`, 'must be empty for a public plugin');
    if (server.extensions === undefined) continue;
    if (!isObject(server.extensions)) {
      fail(`${at}.extensions`, 'must be an object');
      continue;
    }
    checkKnownKeys(`${at}.extensions`, server.extensions, ['com.openai']);
    const openai = server.extensions['com.openai'];
    if (!isObject(openai)) continue;
    checkKnownKeys(`${at}.extensions.com.openai`, openai, ['auth']);
    const auth = openai.auth;
    if (!isObject(auth)) continue;
    const authAt = `${at}.extensions.com.openai.auth`;
    if (!['none', 'oauth', 'mixed'].includes(auth.type))
      fail(`${authAt}.type`, 'must be none, oauth or mixed');
    if (auth.type !== 'none') {
      const mode = auth.client?.mode;
      if (!['provided', 'dcr', 'cimd'].includes(mode))
        fail(`${authAt}.client.mode`, 'must be provided, dcr or cimd');
      if (mode !== 'provided' && auth.client?.clientId !== undefined) {
        fail(`${authAt}.client.clientId`, `must not be set with mode "${mode}"`);
      }
    }
  }
  findForbiddenKeys(where, config);
}

async function checkMcpSchema(config) {
  // The OpenAI auth block sits in mcpServers.<name>.extensions, which the Agent Plugins schema does not
  // describe yet, so it is checked by checkMcp() and left out of the schema check.
  const copy = structuredClone(config);
  for (const server of Object.values(copy.mcpServers ?? {})) {
    if (isObject(server)) delete server.extensions;
  }
  await checkSchema('mcp.json', 'mcp.schema.json', copy);
}

async function checkSkills() {
  let entries;
  try {
    entries = await readdir(path.join(root, 'skills'), { withFileTypes: true });
  } catch {
    return fail('skills/', 'directory is missing');
  }
  const directories = entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name);
  if (directories.length === 0) fail('skills/', 'holds no skills');
  for (const directory of directories.sort()) {
    const file = `skills/${directory}/SKILL.md`;
    let source;
    try {
      source = await readFile(path.join(root, file), 'utf8');
    } catch {
      fail(file, 'is missing');
      continue;
    }
    const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
    if (!match) {
      fail(file, 'must start with YAML frontmatter between --- lines');
      continue;
    }
    let frontmatter;
    try {
      frontmatter = parseYaml(match[1]);
    } catch (error) {
      fail(file, `frontmatter is not valid YAML: ${error.message}`);
      continue;
    }
    if (!isObject(frontmatter)) {
      fail(file, 'frontmatter must be a mapping');
      continue;
    }
    if (frontmatter.name !== directory)
      fail(`${file} name`, `must be "${directory}", the name of its folder`);
    if (!NAME.test(String(frontmatter.name)) || String(frontmatter.name).length > 64) {
      fail(`${file} name`, 'must be lowercase letters, numbers and single hyphens, at most 64 characters');
    }
    checkText(`${file} description`, frontmatter.description, 1024);
    // The dashboard lists each skill with this description.
    checkWording(`${file} description`, frontmatter.description);
    if (!isText(match[2])) fail(file, 'has no instructions after the frontmatter');
    for (const [, tool] of match[2].matchAll(/`(teleleo_[a-z_]+)`/g)) {
      if (!TOOLS.has(tool)) fail(file, `mentions unknown tool "${tool}"`);
    }
  }
}

async function checkVersions(manifest) {
  const pkg = await readJson('package.json');
  if (pkg && pkg.version !== manifest.version) {
    fail('package.json version', `is ${pkg.version}, plugin.json says ${manifest.version}`);
  }
  try {
    const changelog = await readFile(path.join(root, 'CHANGELOG.md'), 'utf8');
    if (!changelog.includes(`## [${manifest.version}]`))
      fail('CHANGELOG.md', `has no section "## [${manifest.version}]"`);
  } catch {
    fail('CHANGELOG.md', 'is missing');
  }
}

const manifest = await readJson('plugin.json');
const mcp = await readJson('mcp.json');
if (mcp) {
  await checkMcpSchema(mcp);
  checkMcp(mcp);
}
if (manifest) {
  await checkManifest(manifest, Object.keys(mcp?.mcpServers ?? {}).length);
  if (root === path.resolve(repository)) await checkVersions(manifest);
}
await checkSkills();

if (errors.length > 0) {
  console.error(`✗ ${errors.length} problem${errors.length === 1 ? '' : 's'} found:\n`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exitCode = 1;
} else {
  console.log(`✓ ${manifest.name} ${manifest.version}: manifest, MCP configuration and skills are valid`);
}
