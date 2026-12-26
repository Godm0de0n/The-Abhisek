import { CREDENTIALS, SKILL_GROUPS, type CredentialItem, type SkillGroup } from '../data/cvData';

export type ThemeMode = 'light' | 'dark';

export interface SqlPreset {
  id: string;
  label: string;
  naturalPrompt: string;
  plannedSql: string;
  columns: string[];
  rows: Array<Record<string, string | number>>;
  synthesis: string;
}

export interface SqlPipelineResult {
  status: 'executed' | 'blocked';
  guardMessage: string;
  plannedSql: string;
  columns: string[];
  rows: Array<Record<string, string | number>>;
  synthesis: string;
}

export interface ContactDraft {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export interface ContactValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof ContactDraft, string>>;
}

export const DATAMIND_PRESETS: SqlPreset[] = [
  {
    id: 'iqr-outliers',
    label: 'IQR Outlier Audit',
    naturalPrompt: 'Which numeric columns show > 2.5× IQR outliers in the Retail Commerce workspace?',
    plannedSql:
      'SELECT dataset_name, column_name, data_type, iqr_outlier_count, quality_score FROM schema_profile ORDER BY iqr_outlier_count DESC LIMIT 4;',
    columns: ['dataset_name', 'column_name', 'data_type', 'iqr_outlier_count', 'quality_score'],
    rows: [
      { dataset_name: 'orders', column_name: 'total_amount', data_type: 'float', iqr_outlier_count: 14, quality_score: 94.2 },
      { dataset_name: 'payments', column_name: 'amount', data_type: 'float', iqr_outlier_count: 9, quality_score: 96.8 },
      { dataset_name: 'products', column_name: 'unit_price', data_type: 'float', iqr_outlier_count: 3, quality_score: 99.1 },
      { dataset_name: 'customers', column_name: 'email', data_type: 'email', iqr_outlier_count: 0, quality_score: 97.4 },
    ],
    synthesis:
      'Instead of hunting through thousands of rows by eye, DataMind immediately flags unusual spikes (> 2.5× IQR), bad emails, duplicates, and blanks — saving time while keeping every query read-only.',
  },
  {
    id: 'fk-pk-joins',
    label: 'FK/PK Discovery',
    naturalPrompt: 'Show discovered relationships across the preloaded Retail Commerce Demo tables.',
    plannedSql:
      'SELECT source_table, fk_column, target_table, pk_column, cardinality FROM er_relationships ORDER BY overlap_pct DESC;',
    columns: ['source_table', 'fk_column', 'target_table', 'pk_column', 'cardinality'],
    rows: [
      { source_table: 'orders', fk_column: 'customer_id', target_table: 'customers', pk_column: 'id', cardinality: 'many-to-one' },
      { source_table: 'payments', fk_column: 'order_id', target_table: 'orders', pk_column: 'id', cardinality: 'one-to-one' },
      { source_table: 'orders', fk_column: 'product_id', target_table: 'products', pk_column: 'id', cardinality: 'many-to-one' },
    ],
    synthesis:
      'Automatically shows how your separate spreadsheets connect (customers, orders, products, payments) as an interactive ER diagram — so anyone can understand the whole picture without writing joins manually.',
  },
  {
    id: 'format-coverage',
    label: '8 File Formats',
    naturalPrompt: 'Summarize all 8 ingestion formats and parsers supported in DataMind AI.',
    plannedSql:
      'SELECT formats, parser_lib, max_limit, storage FROM ingestion_adapters ORDER BY formats ASC;',
    columns: ['formats', 'parser_lib', 'max_limit', 'storage'],
    rows: [
      { formats: 'CSV / TSV', parser_lib: 'papaparse', max_limit: '25 MB · 10x', storage: 'In-Memory' },
      { formats: 'Parquet', parser_lib: 'hyparquet', max_limit: '25 MB · 10x', storage: 'In-Memory' },
      { formats: 'JSON / NDJSON', parser_lib: 'JSON flatten', max_limit: '25 MB · 10x', storage: 'In-Memory' },
      { formats: 'XML / XLSX / XLS', parser_lib: 'fast-xml / xlsx', max_limit: '25 MB · 10x', storage: 'In-Memory' },
    ],
    synthesis:
      'Drop in any of 8 everyday or engineering formats without converting files first — everything stays in temporary server memory and clears the moment you leave.',
  },
];

const FORBIDDEN_SQL_PATTERN = /\b(DROP|DELETE|UPDATE|INSERT|ALTER|TRUNCATE|CREATE|REPLACE|ATTACH|DETACH|PRAGMA|VACUUM)\b/i;

export function isReadOnlySql(sql: string): { allowed: boolean; reason: string } {
  const trimmed = sql.trim();
  if (!trimmed) {
    return { allowed: false, reason: 'Empty SQL statement rejected by Read-Only Guard.' };
  }
  const normalized = trimmed.replace(/--.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '').trim();
  const statements = normalized.split(';').filter((s) => s.trim().length > 0);
  if (statements.length > 1) {
    return { allowed: false, reason: 'Multi-statement SQL chains are blocked by Read-Only SQL Guard.' };
  }
  const match = normalized.match(FORBIDDEN_SQL_PATTERN);
  if (match) {
    return {
      allowed: false,
      reason: `Blocked mutating keyword "${match[1].toUpperCase()}". Only read-only SELECT / WITH queries execute in SQLite WASM.`,
    };
  }
  if (!/^(SELECT|WITH|EXPLAIN)\b/i.test(normalized)) {
    return {
      allowed: false,
      reason: 'Read-Only SQL Guard requires queries to begin with SELECT, WITH, or EXPLAIN.',
    };
  }
  return { allowed: true, reason: 'Verified read-only query. Executed against ephemeral SQLite WASM.' };
}

export function runSimulatedSqlPipeline(presetId: string, customSqlOverride?: string): SqlPipelineResult {
  const preset = DATAMIND_PRESETS.find((p) => p.id === presetId) ?? DATAMIND_PRESETS[0];
  const candidateSql = customSqlOverride !== undefined ? customSqlOverride : preset.plannedSql;
  const guard = isReadOnlySql(candidateSql);

  if (!guard.allowed) {
    return {
      status: 'blocked',
      guardMessage: guard.reason,
      plannedSql: candidateSql,
      columns: [],
      rows: [],
      synthesis: 'Execution halted at Step 2 (Read-Only SQL Guard). No in-memory state was modified.',
    };
  }

  return {
    status: 'executed',
    guardMessage: guard.reason,
    plannedSql: candidateSql,
    columns: preset.columns,
    rows: preset.rows,
    synthesis: preset.synthesis,
  };
}

export type SkillFilterId =
  | 'all'
  | 'databricks'
  | 'dataiku'
  | 'platforms'
  | 'ai-genai'
  | 'languages';

export interface SkillBreakdownResult {
  groups: SkillGroup[];
  supportingTools: string[];
  totalSkillsCount: number;
  preferredSkill: string | null;
  contextSummary: string;
}

const DATABRICKS_ECOSYSTEM_SKILLS = new Set<string>([
  'Databricks',
  'Apache Spark',
  'Apache Spark ML',
  'MLflow',
  'Delta Lake',
  'Unity Catalog',
  'Delta Live Tables (DLT)',
  'Databricks Workflows',
  'Feature Engineering',
  'Feature Store',
  'Hyperopt',
  'Vector Search',
  'Model Serving',
  'Scikit-learn',
  'XGBoost',
  'Model Validation & Metrics',
  'Large Language Models (LLMs)',
  'RAG',
  'AI Agents',
  'LangChain',
  'Semantic Embeddings',
  'Hybrid Search',
  'Guardrails & Grounding',
  'LLM Evaluation',
  'Prompt Engineering',
  'Python',
  'SQL',
  'Pandas',
  'NumPy',
  'EDA & Data Profiling',
  'Outlier Detection (IQR)',
  'Data Cleaning',
]);

const DATAIKU_ECOSYSTEM_SKILLS = new Set<string>([
  'Dataiku DSS',
  'AutoML & Visual Recipes',
  'MLflow',
  'Apache Spark',
  'Apache Spark ML',
  'Feature Engineering',
  'Model Serving',
  'Scikit-learn',
  'XGBoost',
  'TensorFlow',
  'Keras',
  'Model Validation & Metrics',
  'Large Language Models (LLMs)',
  'RAG',
  'AI Agents',
  'NLP',
  'Guardrails & Grounding',
  'LLM Evaluation',
  'Prompt Engineering',
  'Python',
  'SQL',
  'Pandas',
  'NumPy',
  'Statistical Analysis',
  'EDA & Data Profiling',
  'Outlier Detection (IQR)',
  'Data Cleaning',
]);

const DATABRICKS_SUPPORTING_TOOLS = [
  'Azure',
  'Fabric',
  'Power BI',
  'Git/GitHub',
  'Codex',
  'Claude Code',
  'Antigravity',
];

const DATAIKU_SUPPORTING_TOOLS = [
  'Excel',
  'Tableau',
  'Power BI',
  'Git/GitHub',
  'Azure',
  'Codex',
  'Claude Code',
];

export function filterSkillBreakdown(
  filterId: SkillFilterId | string,
  allSupportingTools: string[] = [
    'Power BI',
    'Tableau',
    'Excel',
    'Git/GitHub',
    'Codex',
    'Claude Code',
    'Antigravity',
    'Azure',
    'Fabric',
  ]
): SkillBreakdownResult {
  if (filterId === 'databricks') {
    const groups = SKILL_GROUPS.map((group) => ({
      ...group,
      items: group.items.filter((item) => DATABRICKS_ECOSYSTEM_SKILLS.has(item)),
    })).filter((group) => group.items.length > 0);
    const supportingTools = allSupportingTools.filter((tool) =>
      DATABRICKS_SUPPORTING_TOOLS.includes(tool)
    );
    const totalSkillsCount = groups.reduce((acc, g) => acc + g.items.length, 0);
    return {
      groups,
      supportingTools,
      totalSkillsCount,
      preferredSkill: 'Databricks',
      contextSummary: `5x Databricks Certified (+31 creds) · ${totalSkillsCount} skills & ${supportingTools.length} paired tools`,
    };
  }

  if (filterId === 'dataiku') {
    const groups = SKILL_GROUPS.map((group) => ({
      ...group,
      items: group.items.filter((item) => DATAIKU_ECOSYSTEM_SKILLS.has(item)),
    })).filter((group) => group.items.length > 0);
    const supportingTools = allSupportingTools.filter((tool) =>
      DATAIKU_SUPPORTING_TOOLS.includes(tool)
    );
    const totalSkillsCount = groups.reduce((acc, g) => acc + g.items.length, 0);
    return {
      groups,
      supportingTools,
      totalSkillsCount,
      preferredSkill: 'Dataiku DSS',
      contextSummary: `6x Dataiku DSS Certified · ${totalSkillsCount} skills & ${supportingTools.length} paired tools`,
    };
  }

  if (filterId === 'all') {
    const totalSkillsCount = SKILL_GROUPS.reduce((acc, g) => acc + g.items.length, 0);
    return {
      groups: SKILL_GROUPS,
      supportingTools: allSupportingTools,
      totalSkillsCount,
      preferredSkill: 'Databricks',
      contextSummary: `All ${SKILL_GROUPS.length} pillars · ${totalSkillsCount} skills & ${allSupportingTools.length} other tools`,
    };
  }

  const groups = SKILL_GROUPS.filter((group) => group.id === filterId);
  const totalSkillsCount = groups.reduce((acc, g) => acc + g.items.length, 0);
  const firstSkill = groups[0]?.items[0] ?? null;
  const label = groups[0]?.category ?? 'Selected Pillar';
  return {
    groups,
    supportingTools: [],
    totalSkillsCount,
    preferredSkill: firstSkill,
    contextSummary: `${label} · ${totalSkillsCount} capabilities`,
  };
}

export function filterSkillGroups(groupId: string): SkillGroup[] {
  return filterSkillBreakdown(groupId).groups;
}

export function filterCredentials(group: 'all' | CredentialItem['group']): CredentialItem[] {
  if (group === 'all') {
    return CREDENTIALS;
  }
  return CREDENTIALS.filter((item) => item.group === group);
}

const SKILL_CONNECTIONS: Record<string, string[]> = {
  Databricks: ['v4c.ai (Data Scientist)', '5x Databricks Certified', 'Apache Spark ML', 'Hyperopt'],
  'Dataiku DSS': ['v4c.ai (Data Scientist)', '6x Dataiku DSS Certified', 'Enterprise Analytics'],
  'Google Gemini API': ['DataMind AI', 'Grounded NL-to-SQL', 'Teach Gemini', 'AI Data Chat'],
  'SQLite WASM (sql.js)': ['DataMind AI', 'Read-Only SQL Guard', 'Session-Only Memory Engine'],
  'Next.js': ['AI-Attorney', 'SSR/SSG & API Routes', 'Led 10-Student Team'],
  Firebase: ['AI-Attorney', 'Auth, Firestore & Cloud Storage'],
  Genkit: ['AI-Attorney', 'Document Insight', 'Legal Guidance AI'],
  PaddleOCR: ['AI-Attorney', 'CV Document Processing', '60% Accuracy Boost'],
  Python: ['v4c.ai', 'SkyQuest (SDE Intern AI)', 'AI-Attorney', 'IBM AI Engineering'],
  SQL: ['v4c.ai', 'DataMind AI', 'Databricks Certified Data Analyst Associate'],
  'Large Language Models (LLMs)': ['SkyQuest (SDE Intern AI)', 'DataMind AI', 'RAG & LangChain'],
};

export function getSkillConnections(skillName: string): string[] {
  if (SKILL_CONNECTIONS[skillName]) {
    return SKILL_CONNECTIONS[skillName];
  }
  const group = SKILL_GROUPS.find((g) => g.items.includes(skillName));
  return group ? [`Domain: ${group.category}`, group.description] : ['Core Engineering Stack'];
}

export function validateContactDraft(draft: ContactDraft): ContactValidationResult {
  const errors: Partial<Record<keyof ContactDraft, string>> = {};
  if (!draft.name.trim() || draft.name.trim().length < 2) {
    errors.name = 'Please enter your name (at least 2 characters).';
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(draft.email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }
  if (!draft.subject.trim() || draft.subject.trim().length < 3) {
    errors.subject = 'Please add a short subject line.';
  }
  if (!draft.message.trim() || draft.message.trim().length < 10) {
    errors.message = 'Please include a brief note (at least 10 characters).';
  }
  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function buildMailtoHref(targetEmail: string, draft: ContactDraft): string {
  const body = `Hi Abhisek,\n\n${draft.message.trim()}\n\n— ${draft.name.trim()} (${draft.email.trim()})`;
  return `mailto:${targetEmail}?subject=${encodeURIComponent(draft.subject.trim())}&body=${encodeURIComponent(body)}`;
}

export function resolveInitialTheme(stored: string | null, prefersDark: boolean): ThemeMode {
  if (stored === 'dark' || stored === 'light') {
    return stored;
  }
  return prefersDark ? 'dark' : 'light';
}
