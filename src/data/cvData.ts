export interface ProofMetric {
  value: string;
  label: string;
  context: string;
}

export interface RoleProgression {
  title: string;
  period: string;
  highlight?: string;
}

export interface ExperienceItem {
  id: string;
  company: string;
  role: string;
  period: string;
  location: string;
  award?: string;
  summary: string;
  progression?: RoleProgression[];
  platforms: string[];
}

export interface ProjectCaseStudy {
  id: string;
  index: string;
  title: string;
  subtitle: string;
  period: string;
  roleOwnership: string;
  stack: string[];
  problem: string;
  architecture: string;
  highlights: string[];
  verifiedOutcomes: string[];
  repoUrl?: string;
  liveUrl?: string;
}

export interface SkillGroup {
  id: string;
  category: string;
  description: string;
  items: string[];
}

export interface CredentialItem {
  id: string;
  issuer: string;
  group: 'databricks' | 'dataiku-ibm' | 'honors';
  title: string;
  yearOrDetail: string;
  notes: string;
  credentialId?: string;
  credentialPlatform?: string;
  credentialUrl?: string;
  previewImageUrl?: string;
}

export interface EducationItem {
  id: string;
  institution: string;
  degree: string;
  period: string;
  cgpa: string;
}

export interface HobbyItem {
  id: string;
  index: string;
  title: string;
  subtitle: string;
  description: string;
  tags: string[];
}

export const PROFILE = {
  name: 'Abhisek Nag',
  role: 'Data Scientist',
  headline: "I build ML models & AI agents that don't make things up.",
  subheadline:
    "I'm Abhisek, a Data Scientist at v4c.ai. I turn raw data into reliable machine learning models and practical AI tools — mostly working with Python, SQL, Spark ML, LLMs, and Databricks. Backed by an AI minor from IIT Ropar and a habit of building things people can actually use.",
  location: 'Pune, India',
  email: 'abhisek7264@gmail.com',
  linkedin: 'https://linkedin.com/in/abh1s3k',
  linkedinDisplay: 'linkedin.com/in/abh1s3k',
  github: 'https://github.com/Godm0de0n',
  githubDisplay: 'github.com/Godm0de0n',
  resumeUrl: 'https://github.com/Godm0de0n/Resume/blob/main/Abhisek_Nag.pdf',
};

export const PROOF_METRICS: ProofMetric[] = [
  {
    value: '1+ yr',
    label: 'At v4c.ai',
    context: 'Started Associate, promoted to Data Scientist',
  },
  {
    value: '11x',
    label: 'Certified across data platforms',
    context: '5 Databricks + 6 Dataiku DSS credentials',
  },
  {
    value: '9.02',
    label: 'B.Tech CSE CGPA',
    context: 'VIT Bhopal · plus IIT Ropar AI Minor',
  },
  {
    value: 'Hobbies',
    label: 'Photographer · Rider · Gamer',
    context: 'Coder, AI tinkerer & anime fan',
  },
];

export const EXPERIENCES: ExperienceItem[] = [
  {
    id: 'v4c-ai',
    company: 'v4c.ai',
    role: 'Data Scientist',
    period: 'Sep 2025 – Present',
    location: 'Pune / Remote',
    award: 'V4Star · Individual & Team Awards',
    summary:
      'Promoted from Associate Data Scientist to Data Scientist in 12 months. Delivered a full-lifecycle ML project for the Media domain on Dataiku DSS (94% accuracy on unseen data post-deployment) and built a RAG-based AI bot on Databricks for the Supply Chain domain (reducing work time by 90%).',
    progression: [
      {
        title: 'Data Scientist',
        period: 'Sep 2026 – Present',
        highlight: 'Promoted role · Enterprise ML & GenAI builds on Databricks & Dataiku DSS',
      },
      {
        title: 'Associate Data Scientist',
        period: 'Sep 2025 – Sep 2026',
        highlight: 'V4Star, Individual & Team Awards · Media (94% acc.) & Supply Chain RAG (-90% time)',
      },
    ],
    platforms: ['Databricks', 'Dataiku DSS', 'Apache Spark ML', 'RAG', 'Python', 'SQL'],
  },
  {
    id: 'skyquest',
    company: 'SkyQuest Technology Consulting Pvt. Ltd.',
    role: 'SDE Intern (AI)',
    period: 'Jun 2025 – Sep 2025',
    location: 'Remote',
    summary:
      'Built an automated PPT generator using RAG to synthesize insights from both internal and external data sources, automating repetitive research and deck preparation.',
    platforms: ['Python', 'FastAPI', 'LangChain', 'OpenAI API', 'Gemini API', 'RAG'],
  },
];

export const CASE_STUDIES: ProjectCaseStudy[] = [
  {
    id: 'datamind-ai',
    index: '01',
    title: 'DataMind AI',
    subtitle: 'Spend less time wrestling spreadsheets and more time understanding your numbers',
    period: 'Dec 2026',
    roleOwnership: 'My personal end-to-end build — 10-page analytics app, Express + SQLite WASM backend, SQL Guard & Gemini AI',
    stack: ['React 19', 'TypeScript', 'Express', 'SQLite WASM (sql.js)', 'Google Gemini API', '@xyflow/react', 'Recharts'],
    problem:
      'In daily work — checking sales sheets, personal exports, or messy reports — people lose hours cleaning columns, double-checking totals, and trying to figure out what the numbers actually say. Asking a regular chatbot often leads to guesswork that wastes even more time.',
    architecture:
      'I built DataMind AI so you can just drop in your files and ask plain-English questions to get clear answers fast. Every question runs real read-only SQL inside a private, temporary Express + SQLite WASM (sql.js) session (X-Session-Id, 60m TTL, wiped when you close) — Plan SQL -> Read-Only SQL Guard -> Answer & Chart from real rows.',
    highlights: [
      'Upload up to 10 everyday or heavy files at once (CSV, TSV, Parquet, JSON, NDJSON, XML, XLSX & XLS, 25 MB each) with zero database setup.',
      'Instantly spots missing values, duplicate rows, bad emails, and unusual spikes (> 2.5× IQR) so you catch mistakes in seconds instead of scanning line by line.',
      'Connects separate tables automatically and turns raw rows into interactive charts and ER maps so anyone can understand the full picture faster.',
      'Includes 10 practical workspace pages (Overview, Datasets, AI Data Chat, SQL Builder, Relationships, ERD Map with PNG/SVG/PDF export, Insights, Quality, Review & Refine, Settings) plus "Teach Gemini" plain-English corrections.',
    ],
    verifiedOutcomes: [
      'Saves hours on routine analysis while keeping every AI summary strictly tied to real SQL results and charts.',
      'Zero disk or localStorage storage — closing the tab or clicking Clear Session destroys your in-memory SQLite WASM workspace immediately.',
      'Only compact schema summaries and query results go to Gemini, keeping bulk raw files private.',
    ],
    liveUrl: 'https://datamind-ai-5728.ai.studio/',
    repoUrl: 'https://github.com/Godm0de0n/DataMind-AI',
  },
  {
    id: 'ai-attorney',
    index: '02',
    title: 'AI-Attorney',
    subtitle: 'Helping people understand legal documents faster and get oriented when legal needs come up',
    period: 'May 2023 – Feb 2024',
    roleOwnership: 'My project (led a 10-student team: me + 9 classmates) across Next.js, Firebase, Genkit AI & UI',
    stack: ['Next.js', 'React', 'TypeScript', 'Firebase', 'Genkit', 'Tailwind CSS', 'shadcn/ui'],
    problem:
      'In real life, when a legal need pops up — understanding an agreement, reading dense paperwork, or figuring out which lawyer to call — most people spend hours decoding jargon. I wanted to build one helpful app that saves that time and makes legal info easier to grasp with AI.',
    architecture:
      'Built as a full-stack Next.js (SSR/SSG + API routes) and TypeScript web app backed by Firebase Authentication, Firestore, and Cloud Storage, using Genkit AI to turn uploaded legal docs into clear takeaways, offer guided AI help, and connect users with legal professionals.',
    highlights: [
      'Document Insight saves hours of manual reading by pulling clear, digestible takeaways straight out of uploaded legal documents.',
      'Legal Guidance helps everyday users understand their situation faster before booking a real legal consultation.',
      'Lawyer Locator makes it quick to find legal professionals when a problem needs human representation.',
      'Built responsive, easy-to-use UI with Tailwind CSS and shadcn/ui, secured with Firebase Auth.',
    ],
    verifiedOutcomes: [
      'CV-documented impact: boosted document processing accuracy by 60% and saved roughly 7 hours of manual paperwork.',
      'Open-source academic project published on GitHub (Godm0de0n/Ai-Attorney).',
    ],
    repoUrl: 'https://github.com/Godm0de0n/Ai-Attorney',
  },
];

export const SKILL_GROUPS: SkillGroup[] = [
  {
    id: 'platforms',
    category: 'Data & ML Platforms',
    description:
      'Proficient in Databricks and Dataiku DSS for building lakehouse pipelines, Spark ML models, feature engineering, hyperparameter tuning, and model lifecycle management.',
    items: [
      'Databricks',
      'Dataiku DSS',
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
      'AutoML & Visual Recipes',
    ],
  },
  {
    id: 'ai-genai',
    category: 'ML, Deep Learning & GenAI',
    description:
      'Training classical supervised models and neural networks alongside grounded RAG, LLM evaluation, and multi-step AI agents built to verify outputs instead of guessing.',
    items: [
      'Scikit-learn',
      'XGBoost',
      'TensorFlow',
      'Keras',
      'Model Validation & Metrics',
      'Large Language Models (LLMs)',
      'RAG',
      'AI Agents',
      'LangChain',
      'Hugging Face',
      'Fine-Tuning (LoRA / PEFT)',
      'Semantic Embeddings',
      'Hybrid Search',
      'Guardrails & Grounding',
      'NLP',
      'OpenCV',
      'LLM Evaluation',
      'Prompt Engineering',
    ],
  },
  {
    id: 'languages',
    category: 'Languages, Data & Statistics',
    description:
      'Analytical daily drivers for querying large tables, exploratory data analysis (EDA), schema profiling, IQR outlier detection, and preparing clean model-ready features.',
    items: [
      'Python',
      'SQL',
      'Pandas',
      'NumPy',
      'Statistical Analysis',
      'EDA & Data Profiling',
      'Outlier Detection (IQR)',
      'Data Cleaning',
      'Matplotlib',
      'C++',
    ],
  },
];

export const SUPPORTING_TOOLS: string[] = [
  'Power BI',
  'Tableau',
  'Excel',
  'Git/GitHub',
  'Codex',
  'Claude Code',
  'Antigravity',
  'Azure',
  'Fabric',
];

export const SKILL_DESCRIPTIONS: Record<string, string> = {
  Databricks:
    'My primary lakehouse environment for PySpark ETL, collaborative notebooks, ML training, and taking enterprise models to production.',
  'Dataiku DSS':
    'Enterprise visual and code data science studio for building governed workflows, AutoML pipelines, and repeatable recipes (6x certified).',
  'Apache Spark':
    'Distributed compute engine for processing multi-million-row tables in parallel without hitting single-machine memory limits.',
  'Apache Spark ML':
    'Scalable pipeline API for feature transformers, distributed estimators, and cross-validated training across Spark DataFrames.',
  MLflow:
    'Tracks model parameters, evaluation metrics, artifacts, and model versions so every experiment stays reproducible.',
  'Delta Lake':
    'ACID storage layer over cloud data lakes giving reliable schema enforcement, upserts, and time-travel rollbacks.',
  'Unity Catalog':
    'Unified Databricks governance across schemas, tables, models, and lineage with fine-grained access control.',
  'Delta Live Tables (DLT)':
    'Declarative batch and streaming pipelines with built-in data quality expectations and automated dependency graphs.',
  'Databricks Workflows':
    'Orchestrating multi-task ETL, Spark ML training, and scheduled scoring jobs reliably in production.',
  Hyperopt:
    'Distributed Bayesian hyperparameter tuning (TPE) to discover stronger model parameters in a fraction of grid-search time.',
  'Feature Engineering':
    'Turning raw columns into meaningful signals, rolling aggregates, and leakage-safe encodings that drive real accuracy gains.',
  'Feature Store':
    'Centralized feature registry keeping offline training sets and online inference tables consistent without training-serving skew.',
  'Vector Search':
    'Indexing high-dimensional text embeddings so RAG pipelines retrieve the right context in milliseconds.',
  'Model Serving':
    'Hosting versioned ML and LLM endpoints with scalable throughput for real-time apps and batch inference.',
  'AutoML & Visual Recipes':
    'Rapid baseline benchmarking, visual data prep, and governed flow automation inside Dataiku DSS and Databricks.',
  'Scikit-learn':
    'Go-to toolkit for clean baseline models, cross-validation, preprocessing pipelines, and classic tabular ML algorithms.',
  XGBoost:
    'Gradient-boosted decision trees for high-accuracy tabular classification, regression, and interpretable feature importance.',
  TensorFlow:
    'Deep learning framework for training, evaluating, and exporting custom neural architectures at scale.',
  Keras:
    'High-level neural network API used for fast deep learning experiments and CNN modeling (IBM AI Engineering capstone).',
  'Model Validation & Metrics':
    'Rigorous stratified cross-validation, ROC-AUC, F1, precision/recall, and residual checks before promoting any model.',
  'Large Language Models (LLMs)':
    'Designing structured prompting, tool-calling, and context grounding over frontier models so outputs stay dependable.',
  RAG:
    'Connecting LLMs to verified documents and SQL tables so answers are backed by retrieved facts rather than guesswork.',
  'AI Agents':
    'Multi-step plan, execute, and verify workflows (like DataMind AI SQL Guard) built so agents check their own work.',
  LangChain:
    'Orchestrating prompt chains, retrievers, output parsers, and tool integrations across multi-step LLM applications.',
  'Hugging Face':
    'Using open-weight transformer models, tokenizers, and sentence embeddings for custom NLP and retrieval tasks.',
  'Fine-Tuning (LoRA / PEFT)':
    'Adapting open-weight models efficiently on domain tasks with low-rank adapters when prompting alone hits a ceiling.',
  'Semantic Embeddings':
    'Encoding text, tables, and user queries into dense vectors so meaning matches even when exact keywords differ.',
  'Hybrid Search':
    'Combining dense vector similarity with keyword/BM25 matching and reranking for sharper retrieval precision.',
  'Guardrails & Grounding':
    'Enforcing strict schemas, read-only query checks, and source-grounded synthesis so AI agents do not hallucinate.',
  NLP:
    'Extracting structure, entities, and plain-English takeaways from messy real-world text and legal paperwork.',
  OpenCV:
    'Image cleanup, alignment, and preprocessing pipelines that boost OCR extraction accuracy on scanned documents.',
  'LLM Evaluation':
    'Checking faithfulness, SQL validity, and edge-case failure modes before letting generative features face users.',
  'Prompt Engineering':
    'Writing tight schema constraints, few-shot examples, and guardrails that turn unpredictable models into reliable components.',
  Python:
    'Daily workhorse language across data pipelines, modeling, automation scripts, and backend AI services.',
  SQL:
    'Writing joins, CTEs, window functions, and safe read-only queries across warehouses and in-memory SQLite engines.',
  Pandas:
    'Fast tabular slicing, reshaping, joins, and quick sanity diagnostics during exploratory data work.',
  NumPy:
    'Vectorized array math and matrix operations powering fast numerical calculations under the hood.',
  'Statistical Analysis':
    'Testing distributions, correlations, and variance so decisions rest on math instead of surface-level averages.',
  'EDA & Data Profiling':
    'Auditing unfamiliar datasets upfront — checking cardinality, null rates, and distributions before modeling.',
  'Outlier Detection (IQR)':
    'Automatically spotting extreme spikes (> 2.5× IQR) and data-entry errors before they skew analysis or models.',
  'Data Cleaning':
    'Fixing broken types, catching bad emails, deduplicating records, and handling missing values cleanly.',
  Matplotlib:
    'Plotting distributions, residuals, and quick diagnostic visuals to understand data behavior at a glance.',
  'C++':
    'Strong algorithmic and performance foundation from B.Tech CS fundamentals and competitive engineering.',
};

export const CREDENTIALS: CredentialItem[] = [
  {
    id: 'db-de-assoc',
    issuer: 'Databricks',
    group: 'databricks',
    title: 'Databricks Certified Data Engineer Associate',
    yearOrDetail: 'Associate',
    notes: 'Lakehouse architecture, Delta Lake pipelines, Spark SQL, and production ELT workflows.',
    credentialId: 'fb95231a-db80-4bd3-8c87-5d9f459762c5',
    credentialPlatform: 'Accredible · Databricks',
    credentialUrl: 'https://credentials.databricks.com/fb95231a-db80-4bd3-8c87-5d9f459762c5#acc.1ctWXzYd',
    previewImageUrl: '/credential-previews/db-de-assoc.png',
  },
  {
    id: 'db-da-assoc',
    issuer: 'Databricks',
    group: 'databricks',
    title: 'Databricks Certified Data Analyst Associate',
    yearOrDetail: 'Associate',
    notes: 'Databricks SQL warehouses, analytical queries, lakehouse governance, and BI reporting.',
    credentialId: 'ad745cd3-132a-4838-8352-f576782888b4',
    credentialPlatform: 'Accredible · Databricks',
    credentialUrl: 'https://credentials.databricks.com/ad745cd3-132a-4838-8352-f576782888b4#acc.PnfL1gk2',
    previewImageUrl: '/credential-previews/db-da-assoc.png',
  },
  {
    id: 'db-genai-assoc',
    issuer: 'Databricks',
    group: 'databricks',
    title: 'Databricks Certified Generative AI Engineer Associate',
    yearOrDetail: 'Associate',
    notes: 'RAG pipelines, vector search, LLM grounding, and production evaluation on Databricks.',
    credentialId: 'fccd8a78-8796-4aeb-8df7-b6c535d922bc',
    credentialPlatform: 'Accredible · Databricks',
    credentialUrl: 'https://credentials.databricks.com/fccd8a78-8796-4aeb-8df7-b6c535d922bc#acc.24Ww7Gt8',
    previewImageUrl: '/credential-previews/db-genai-assoc.png',
  },
  {
    id: 'db-de-pro',
    issuer: 'Databricks',
    group: 'databricks',
    title: 'Databricks Certified Data Engineer Professional',
    yearOrDetail: 'Professional',
    notes: 'Advanced Spark optimization, Delta Live Tables, Unity Catalog governance, and CI/CD.',
    credentialId: '8ab5561a-13fa-47a9-9eb3-c73ba46108ab',
    credentialPlatform: 'Accredible · Databricks',
    credentialUrl: 'https://credentials.databricks.com/8ab5561a-13fa-47a9-9eb3-c73ba46108ab#acc.JBaLW518',
    previewImageUrl: '/credential-previews/db-de-pro.png',
  },
  {
    id: 'db-ml-assoc',
    issuer: 'Databricks',
    group: 'databricks',
    title: 'Databricks Certified Machine Learning Engineer Associate',
    yearOrDetail: 'Associate',
    notes: 'Spark ML, Feature Store, MLflow tracking, Hyperopt tuning, and model deployment.',
    credentialId: 'b8b2d19d-0909-43ca-a5f6-e76ed0190f70',
    credentialPlatform: 'Accredible · Databricks',
    credentialUrl: 'https://credentials.databricks.com/b8b2d19d-0909-43ca-a5f6-e76ed0190f70#acc.o0m4Cxtj',
    previewImageUrl: '/credential-previews/db-ml-assoc.png',
  },
  {
    id: 'db-wallet-31',
    issuer: 'Databricks',
    group: 'databricks',
    title: '+31 More Databricks Credentials',
    yearOrDetail: '31+ badges',
    notes: 'Full verified wallet with 31+ additional Databricks accreditation and specialty badges.',
    credentialId: 'Wallet: abhiseknag194150',
    credentialPlatform: 'Accredible Wallet · Databricks',
    credentialUrl: 'https://credentials.databricks.com/profile/abhiseknag194150/wallet',
    previewImageUrl: '/credential-previews/db-wallet-31.png',
  },
  {
    id: 'dataiku-core',
    issuer: 'Dataiku',
    group: 'dataiku-ibm',
    title: 'Core Designer Certificate',
    yearOrDetail: 'Dataiku DSS',
    notes: 'Visual data preparation, joins, recipes, and end-to-end flow orchestration in Dataiku DSS.',
    credentialId: 'wd4kggmz5f7o',
    credentialPlatform: 'Skilljar · Dataiku',
    credentialUrl: 'https://verify.skilljar.com/c/wd4kggmz5f7o',
    previewImageUrl: '/credential-previews/dataiku-core.png',
  },
  {
    id: 'dataiku-adv',
    issuer: 'Dataiku',
    group: 'dataiku-ibm',
    title: 'Advanced Designer Certificate',
    yearOrDetail: 'Dataiku DSS',
    notes: 'Partitioning, scenarios, automation metrics, and complex pipeline architecture in DSS.',
    credentialId: '9mf59vonhw5r',
    credentialPlatform: 'Skilljar · Dataiku',
    credentialUrl: 'https://verify.skilljar.com/c/9mf59vonhw5r',
    previewImageUrl: '/credential-previews/dataiku-adv.png',
  },
  {
    id: 'dataiku-ml',
    issuer: 'Dataiku',
    group: 'dataiku-ibm',
    title: 'ML Practitioner Certificate',
    yearOrDetail: 'Dataiku DSS',
    notes: 'Feature engineering, model training, validation splits, and AutoML evaluation in Dataiku.',
    credentialId: 'pdygj3ai7or3',
    credentialPlatform: 'Skilljar · Dataiku',
    credentialUrl: 'https://verify.skilljar.com/c/pdygj3ai7or3',
    previewImageUrl: '/credential-previews/dataiku-ml.png',
  },
  {
    id: 'dataiku-mlops',
    issuer: 'Dataiku',
    group: 'dataiku-ibm',
    title: 'MLOps Practitioner Certificate',
    yearOrDetail: 'Dataiku DSS',
    notes: 'Model packaging, API nodes, drift monitoring, and governed lifecycle deployment.',
    credentialId: '5qqkgrnrcmq9',
    credentialPlatform: 'Skilljar · Dataiku',
    credentialUrl: 'https://verify.skilljar.com/c/5qqkgrnrcmq9',
    previewImageUrl: '/credential-previews/dataiku-mlops.png',
  },
  {
    id: 'dataiku-genai',
    issuer: 'Dataiku',
    group: 'dataiku-ibm',
    title: 'Generative AI Practitioner Certificate',
    yearOrDetail: 'Dataiku DSS',
    notes: 'LLM Mesh workflows, grounded prompt pipelines, and enterprise GenAI governance.',
    credentialId: 'gmvbvy8sazcv',
    credentialPlatform: 'Skilljar · Dataiku',
    credentialUrl: 'https://verify.skilljar.com/c/gmvbvy8sazcv',
    previewImageUrl: '/credential-previews/dataiku-genai.png',
  },
  {
    id: 'dataiku-dev',
    issuer: 'Dataiku',
    group: 'dataiku-ibm',
    title: 'Developer Certificate',
    yearOrDetail: 'Dataiku DSS',
    notes: 'Custom Python recipes, Dataiku APIs, reusable plugins, and code-first extensions.',
    credentialId: '3duorx9kq7v5',
    credentialPlatform: 'Skilljar · Dataiku',
    credentialUrl: 'https://verify.skilljar.com/c/3duorx9kq7v5',
    previewImageUrl: '/credential-previews/dataiku-dev.png',
  },
  {
    id: 'ibm-ai',
    issuer: 'IBM · Coursera',
    group: 'dataiku-ibm',
    title: 'IBM AI Engineering',
    yearOrDetail: 'Professional Cert',
    notes: 'Deep Learning & Neural Networks with Keras, PyTorch, ML pipelines, and AI Capstone.',
    credentialId: '2TPMBK8NBBZE',
    credentialPlatform: 'Coursera · IBM',
    credentialUrl: 'https://www.coursera.org/account/accomplishments/professional-cert/2TPMBK8NBBZE',
    previewImageUrl: '/credential-previews/ibm-ai.png',
  },
  {
    id: 'v4star',
    issuer: 'v4c.ai',
    group: 'honors',
    title: 'V4Star Award & V4C Awards',
    yearOrDetail: 'Industry honors',
    notes: 'Earned the V4Star Award alongside both the V4C Individual Award and V4C Team Award for enterprise ML & GenAI delivery.',
    credentialId: 'Individual & Team Honors · v4c.ai',
    credentialPlatform: 'Enterprise Recognition',
  },
  {
    id: 'flipkart-grid',
    issuer: 'Flipkart',
    group: 'honors',
    title: 'Flipkart GRID 5.0',
    yearOrDetail: 'Phase 2',
    notes: 'Advanced to Phase 2 in the national Flipkart GRID 5.0 engineering challenge.',
    credentialId: 'National Engineering Challenge',
    credentialPlatform: 'Flipkart Recognition',
  },
  {
    id: 'sih-round3',
    issuer: 'Smart India Hackathon',
    group: 'honors',
    title: 'Smart India Hackathon',
    yearOrDetail: 'Round 3',
    notes: 'Reached Round 3 in the national Smart India Hackathon competition.',
    credentialId: 'National Innovation Finalist Track',
    credentialPlatform: 'Government of India · SIH',
  },
];

export const EDUCATION: EducationItem[] = [
  {
    id: 'iit-ropar',
    institution: 'Indian Institute of Technology (IIT), Ropar',
    degree: 'Minor in Artificial Intelligence',
    period: 'Dec 2024 – Jan 2026',
    cgpa: '7.32 / 10',
  },
  {
    id: 'vit-bhopal',
    institution: 'VIT Bhopal University',
    degree: 'B.Tech. in Computer Science & Engineering',
    period: '2021 – 2025',
    cgpa: '9.02 / 10',
  },
];

export const HOBBIES: HobbyItem[] = [
  {
    id: 'photography',
    index: '01',
    title: 'Photography',
    subtitle: 'Chasing good light, candid frames, and quiet street stories',
    description:
      "Photography is how I slow down and actually notice the world around me. Whether it's golden hour hitting an empty highway, a rainy evening street reflection, or a spontaneous moment with friends, I love looking for frames most people walk right past. There's something deeply satisfying about dialing in exposure and composition by hand until the shot matches what the moment felt like. Every photo ends up becoming a timestamped memory I genuinely enjoy revisiting.",
    tags: ['Camera', 'Street & Travel', 'Golden Hour'],
  },
  {
    id: 'riding',
    index: '02',
    title: 'Riding',
    subtitle: 'Open highways, winding climbs, and discovering roads across India',
    description:
      "Nothing resets my head faster than getting on two wheels and leaving city traffic behind. I love the rhythm of long highway rides across India — early-morning chill, shifting through twisty mountain roads, and stopping at random roadside chai stalls with no strict schedule. Riding demands total focus in the best way possible, pulling me completely away from laptops and notifications. Every trip leaves me with new routes, fresh stories, and a clearer mind.",
    tags: ['Motorcycles', 'Long Rides', 'Open Roads'],
  },
  {
    id: 'gaming',
    index: '03',
    title: 'Gaming',
    subtitle: 'Late-night mouse & keyboard sessions, sharp worlds, and co-op chaos',
    description:
      "When I want to properly unwind after a heavy day of models and debugging, I jump straight into a game with my mouse and keyboard. I appreciate games that either reward crisp mechanics and fast thinking or drop you into a richly built world where every detail matters. Sometimes it's grinding competitive matches to sharpen focus; other times it's sinking hours into a story-driven campaign with great pacing. It's my favorite mix of fun, challenge, and switching off.",
    tags: ['Mouse & Keyboard', 'Story Worlds', 'Competitive'],
  },
  {
    id: 'coding',
    index: '04',
    title: 'Coding',
    subtitle: 'Building practical side tools, experiments, and late-night ideas',
    description:
      "Even outside work, I genuinely enjoy opening a blank editor just to build things that make life a little smarter or more interesting. Coding lets me turn random 'what if' thoughts into working apps, tiny scripts, or interactive experiments in a single weekend. I like jumping between Python, SQL, TypeScript, and clean interfaces — constantly picking up new patterns by actually shipping instead of just reading docs. Solving a stubborn bug at midnight still feels like a small win every single time.",
    tags: ['Laptop & Code', 'Side Projects', 'Shipping'],
  },
  {
    id: 'ai',
    index: '05',
    title: 'AI',
    subtitle: 'Reading new releases, papers, and tools to separate signal from hype',
    description:
      "AI moves fast enough that keeping up feels like reading a brand-new newspaper every morning, and I honestly love that pace. I spend time skimming fresh papers, testing newly launched models, and comparing agent frameworks to see what actually holds up in real workflows versus what's just flashy demos. Tracking the ecosystem helps me think more clearly about reliability, evaluation, and practical use cases. Curiosity drives me to stay sharp on where the field is heading next.",
    tags: ['AI News', 'Papers & Models', 'Real-World GenAI'],
  },
  {
    id: 'anime',
    index: '06',
    title: 'Anime',
    subtitle: 'Great storytelling, wild worlds, and unforgettable characters',
    description:
      "Anime is my favorite way to unwind when I want stories that aren't afraid to take big swings. I love how a great series can jump effortlessly from quiet, emotional character moments to jaw-dropping action and sharp mysteries hidden under rich world-building. Whether it's a long-running classic or a tight seasonal favorite, great direction, killer soundtracks, and honest character growth always pull me right in. It's the easiest way to disconnect from data and screens for a bit and just enjoy a really well-told story.",
    tags: ['Storytelling', 'World-Building', 'Downtime'],
  },
];

