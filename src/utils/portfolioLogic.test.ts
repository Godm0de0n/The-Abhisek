import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMailtoHref,
  filterCredentials,
  filterSkillBreakdown,
  filterSkillGroups,
  getSkillConnections,
  isReadOnlySql,
  resolveInitialTheme,
  runSimulatedSqlPipeline,
  validateContactDraft,
} from './portfolioLogic';
import { CREDENTIALS, SKILL_DESCRIPTIONS, SKILL_GROUPS, SUPPORTING_TOOLS } from '../data/cvData';

test('isReadOnlySql allows valid SELECT and WITH statements', () => {
  assert.equal(isReadOnlySql('SELECT * FROM schema_profile;').allowed, true);
  assert.equal(isReadOnlySql('WITH cte AS (SELECT 1) SELECT * FROM cte').allowed, true);
});

test('isReadOnlySql blocks mutating statements and multi-statement chains', () => {
  assert.equal(isReadOnlySql('DROP TABLE users;').allowed, false);
  assert.equal(isReadOnlySql('DELETE FROM schema_profile WHERE 1=1').allowed, false);
  assert.equal(isReadOnlySql('SELECT 1; DROP TABLE users;').allowed, false);
  assert.equal(isReadOnlySql('   ').allowed, false);
});

test('runSimulatedSqlPipeline executes presets and halts blocked queries', () => {
  const ok = runSimulatedSqlPipeline('iqr-outliers');
  assert.equal(ok.status, 'executed');
  assert.ok(ok.rows.length > 0);

  const blocked = runSimulatedSqlPipeline('iqr-outliers', 'DROP TABLE schema_profile;');
  assert.equal(blocked.status, 'blocked');
  assert.equal(blocked.rows.length, 0);
});

test('filterSkillGroups and filterCredentials return expected subsets', () => {
  assert.equal(filterSkillGroups('all').length, 3);
  assert.equal(filterSkillGroups('platforms').length, 1);
  assert.equal(filterCredentials('databricks').length, 6);
  assert.equal(filterCredentials('dataiku-ibm').length, 7);
  assert.equal(filterCredentials('honors').length, 3);
  assert.equal(filterCredentials('all').length, 16);
});

test('filterSkillBreakdown filters skills and supporting tools for Databricks and Dataiku DSS', () => {
  const all = filterSkillBreakdown('all', SUPPORTING_TOOLS);
  assert.equal(all.groups.length, 3);
  assert.equal(all.supportingTools.length, SUPPORTING_TOOLS.length);

  const db = filterSkillBreakdown('databricks', SUPPORTING_TOOLS);
  assert.equal(db.preferredSkill, 'Databricks');
  assert.equal(db.groups.length, 3);
  const dbPlatformItems = db.groups[0].items;
  assert.ok(dbPlatformItems.includes('Databricks'));
  assert.ok(dbPlatformItems.includes('Delta Live Tables (DLT)'));
  assert.ok(!dbPlatformItems.includes('Dataiku DSS'));
  assert.ok(db.supportingTools.includes('Azure'));
  assert.ok(db.supportingTools.includes('Fabric'));
  assert.ok(!db.supportingTools.includes('Excel'));

  const dss = filterSkillBreakdown('dataiku', SUPPORTING_TOOLS);
  assert.equal(dss.preferredSkill, 'Dataiku DSS');
  assert.equal(dss.groups.length, 3);
  const dssPlatformItems = dss.groups[0].items;
  assert.ok(dssPlatformItems.includes('Dataiku DSS'));
  assert.ok(dssPlatformItems.includes('AutoML & Visual Recipes'));
  assert.ok(!dssPlatformItems.includes('Databricks'));
  assert.ok(!dssPlatformItems.includes('Delta Lake'));
  assert.ok(dss.supportingTools.includes('Excel'));
  assert.ok(dss.supportingTools.includes('Tableau'));
});

test('getSkillConnections returns verified connections for core skills', () => {
  const conns = getSkillConnections('Databricks');
  assert.ok(conns.includes('5x Databricks Certified'));
});

test('validateContactDraft rejects invalid or empty fields and accepts valid input', () => {
  const invalid = validateContactDraft({
    name: '',
    email: 'not-an-email',
    subject: 'Hi',
    message: 'Too short',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.name);
  assert.ok(invalid.errors.email);
  assert.ok(invalid.errors.subject);
  assert.ok(invalid.errors.message);

  const valid = validateContactDraft({
    name: 'Recruiter Name',
    email: 'recruiter@company.com',
    subject: 'Data Scientist Role',
    message: 'Would love to discuss an ML engineering opportunity.',
  });
  assert.equal(valid.valid, true);
  assert.match(buildMailtoHref('abhisek7264@gmail.com', {
    name: 'Recruiter Name',
    email: 'recruiter@company.com',
    subject: 'Data Scientist Role',
    message: 'Would love to discuss an ML engineering opportunity.',
  }), /^mailto:abhisek7264@gmail\.com\?subject=/);
});

test('resolveInitialTheme honors stored preference and falls back to system preference', () => {
  assert.equal(resolveInitialTheme('dark', false), 'dark');
  assert.equal(resolveInitialTheme('light', true), 'light');
  assert.equal(resolveInitialTheme(null, true), 'dark');
  assert.equal(resolveInitialTheme(null, false), 'light');
});

test('every sub-topic in SKILL_GROUPS has a non-empty description and Other tools are present', () => {
  for (const group of SKILL_GROUPS) {
    for (const item of group.items) {
      assert.ok(
        SKILL_DESCRIPTIONS[item] && SKILL_DESCRIPTIONS[item].trim().length > 15,
        `Missing description for ${item}`
      );
    }
  }
  for (const tool of ['Power BI', 'Tableau', 'Excel', 'Git/GitHub', 'Codex', 'Claude Code', 'Antigravity', 'Azure', 'Fabric']) {
    assert.ok(SUPPORTING_TOOLS.includes(tool), `Missing other tool ${tool}`);
  }
});

test('all Databricks, Dataiku, and IBM credentials include verified https URLs, IDs, and webpage previews', () => {
  const certifiedItems = CREDENTIALS.filter((c) => c.group !== 'honors');
  assert.equal(certifiedItems.length, 13);
  for (const item of certifiedItems) {
    assert.ok(item.credentialUrl?.startsWith('https://'), `Missing https URL for ${item.title}`);
    assert.ok(item.credentialId && item.credentialId.length > 4, `Missing credential ID for ${item.title}`);
    assert.ok(item.previewImageUrl?.startsWith('/credential-previews/'), `Missing previewImageUrl for ${item.title}`);
  }
});
