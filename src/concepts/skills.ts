/**
 * The catalogues of skills and interests people pick from, and the hours-per-week ranges.
 * Shared by the backend (matching) and the frontend (pickers); no dependencies.
 *
 * People may still enter text that is not in a catalogue. Such entries match only text that
 * is equal after normalizing, and they never get related-entry credit.
 */

export interface CatalogueEntry {
  name: string;
  group: string;
  aliases: readonly string[];
}

/** A catalogue entry written as a name, or as [name, ...aliases]. */
type Raw = string | readonly [string, ...string[]];

/** Credit for a wanted entry that is missing but has a related entry (same group). */
export const RELATED_CREDIT = 0.5;

export const MAX_SKILLS = 15;
export const MAX_INTERESTS = 10;
export const MAX_NEEDED_SKILLS = 8;

/** Trimmed, lowercased, inner whitespace collapsed. */
export function normalize(text: string): string {
  return text.trim().toLowerCase().replace(/\s+/g, " ");
}

/** The words of a normalized name: "node.js" gives node, js; "c++" stays c++. */
function words(text: string): string[] {
  return text.split(/[^a-z0-9+#]+/).filter((word) => word.length > 0);
}

export class Catalogue {
  readonly entries: readonly CatalogueEntry[];
  readonly groups: readonly string[];
  /** Normalized name or alias → entry. */
  readonly #lookup = new Map<string, CatalogueEntry>();

  constructor(groups: Record<string, readonly Raw[]>) {
    const entries: CatalogueEntry[] = [];
    for (const [group, raws] of Object.entries(groups)) {
      for (const raw of raws) {
        const [name, ...aliases] = typeof raw === "string" ? [raw] : raw;
        entries.push({ name: name!, group, aliases });
      }
    }
    this.entries = entries;
    this.groups = Object.keys(groups);
    for (const entry of entries) this.#lookup.set(normalize(entry.name), entry);
    // Names win over aliases.
    for (const entry of entries) {
      for (const alias of entry.aliases) {
        const key = normalize(alias);
        if (!this.#lookup.has(key)) this.#lookup.set(key, entry);
      }
    }
  }

  /** The catalogue entry for a name or alias, ignoring case and spacing. */
  find(text: string): CatalogueEntry | undefined {
    return this.#lookup.get(normalize(text));
  }

  /** The comparison key: the entry's normalized name, or the normalized text when unknown. */
  canonical(text: string): string {
    const entry = this.find(text);
    return entry ? normalize(entry.name) : normalize(text);
  }

  /** The group of a known entry. */
  groupOf(text: string): string | undefined {
    return this.find(text)?.group;
  }

  /**
   * Entries matching what someone typed, best first: an exact name or alias ("js" →
   * JavaScript), names starting with the query, then
   * names with a word starting with it, then entries with an alias (or alias word) starting
   * with it. An empty query lists every entry in catalogue order. `exclude` hides entries
   * already chosen.
   */
  search(query: string, exclude: Iterable<string> = []): CatalogueEntry[] {
    const excluded = new Set([...exclude].map((text) => this.canonical(text)));
    const available = this.entries.filter((entry) => !excluded.has(normalize(entry.name)));
    const q = normalize(query);
    if (q === "") return available;
    const ranked: { entry: CatalogueEntry; rank: number }[] = [];
    for (const entry of available) {
      const name = normalize(entry.name);
      let rank = -1;
      if (name === q || entry.aliases.some((alias) => normalize(alias) === q)) rank = 0;
      else if (name.startsWith(q)) rank = 0.5;
      else if (words(name).some((word) => word.startsWith(q))) rank = 1;
      else if (
        entry.aliases.some((alias) => {
          const text = normalize(alias);
          return text.startsWith(q) || words(text).some((word) => word.startsWith(q));
        })
      ) {
        rank = 2;
      }
      if (rank >= 0) ranked.push({ entry, rank });
    }
    return ranked
      .sort(
        (a, b) =>
          a.rank - b.rank ||
          a.entry.name.length - b.entry.name.length ||
          a.entry.name.localeCompare(b.entry.name),
      )
      .map(({ entry }) => entry);
  }

  /**
   * How much of `wanted` is covered by `have`, from 0 to 1: each wanted entry counts 1 when
   * `have` contains it, RELATED_CREDIT when `have` has another entry from its group, else 0.
   * An empty `wanted` gives 1.
   */
  coverage(wanted: Iterable<string>, have: Iterable<string>): number {
    const wantedKeys = new Set([...wanted].map((text) => this.canonical(text)));
    if (wantedKeys.size === 0) return 1;
    const haveKeys = new Set<string>();
    const haveGroups = new Set<string>();
    for (const text of have) {
      haveKeys.add(this.canonical(text));
      const group = this.groupOf(text);
      if (group !== undefined) haveGroups.add(group);
    }
    let total = 0;
    for (const key of wantedKeys) {
      if (haveKeys.has(key)) total += 1;
      else {
        const group = this.groupOf(key);
        if (group !== undefined && haveGroups.has(group)) total += RELATED_CREDIT;
      }
    }
    return total / wantedKeys.size;
  }
}

export const SKILLS = new Catalogue({
  "Software engineering": [
    ["Software engineering", "swe", "software development", "programming", "coding"],
    ["Full-stack development", "full stack", "fullstack"],
    "Algorithms",
    "System design",
    ["Testing & QA", "qa", "testing", "unit testing", "test automation"],
    "Open source",
    "Distributed systems",
    ["Compilers", "programming languages"],
    ["Operating systems", "os"],
    "Performance optimization",
  ],
  "Programming languages": [
    "Python",
    ["JavaScript", "js", "ecmascript"],
    ["TypeScript", "ts"],
    "Java",
    "C",
    ["C++", "cpp"],
    ["C#", "csharp"],
    ["Go", "golang"],
    "Rust",
    "Swift",
    "Kotlin",
    "Ruby",
    "PHP",
    "Scala",
    ["R", "rstats"],
    "MATLAB",
    "Julia",
    "Haskell",
    "OCaml",
    "Elixir",
    "Lua",
    "Dart",
    ["SQL", "structured query language"],
    ["Bash", "shell scripting", "shell", "zsh"],
    "Assembly",
    "Objective-C",
  ],
  Frontend: [
    ["Frontend development", "frontend", "front end", "front-end", "web development", "web dev"],
    ["React", "react.js", "reactjs"],
    ["Vue", "vue.js", "vuejs"],
    "Angular",
    "Svelte",
    ["Next.js", "nextjs"],
    "Nuxt",
    "HTML",
    "CSS",
    ["Tailwind CSS", "tailwind"],
    ["Sass", "scss"],
    "Redux",
    ["Web accessibility", "a11y", "accessibility", "wcag"],
    "Web performance",
    "WebGL",
    "Three.js",
    ["D3.js", "d3"],
    ["Browser extensions", "chrome extensions"],
    ["Progressive web apps", "pwa"],
  ],
  Backend: [
    ["Backend development", "backend", "back end", "back-end", "server-side"],
    ["Node.js", "node", "nodejs"],
    "Express",
    "Django",
    "Flask",
    "FastAPI",
    ["Ruby on Rails", "rails"],
    ["Spring Boot", "spring"],
    [".NET", "dotnet", "asp.net"],
    "Laravel",
    ["REST APIs", "rest", "api design", "apis"],
    "GraphQL",
    "gRPC",
    ["WebSockets", "realtime", "real-time"],
    "Microservices",
    ["Payments integration", "stripe", "payments"],
    ["Serverless", "lambda", "cloud functions"],
    ["Message queues", "kafka", "rabbitmq"],
  ],
  Databases: [
    ["PostgreSQL", "postgres"],
    "MySQL",
    ["MongoDB", "mongo"],
    "Redis",
    "SQLite",
    "Firebase",
    "Supabase",
    "DynamoDB",
    ["Elasticsearch", "search engines"],
    ["Database design", "data modeling", "schema design"],
    ["Vector databases", "vector db", "pinecone"],
  ],
  Mobile: [
    ["Mobile development", "mobile", "mobile apps", "apps"],
    ["iOS development", "ios", "iphone apps"],
    ["Android development", "android"],
    "React Native",
    "Flutter",
    "SwiftUI",
    "Jetpack Compose",
  ],
  "Cloud & DevOps": [
    "DevOps",
    ["AWS", "amazon web services"],
    ["Google Cloud", "gcp"],
    "Azure",
    "Docker",
    ["Kubernetes", "k8s"],
    ["Terraform", "infrastructure as code", "iac"],
    ["CI/CD", "continuous integration", "github actions"],
    "Linux",
    ["Site reliability engineering", "sre"],
    ["Monitoring & observability", "observability", "logging"],
    "Computer networking",
    "Cloud architecture",
  ],
  Security: [
    ["Cybersecurity", "security", "infosec"],
    ["Application security", "appsec"],
    ["Penetration testing", "pentesting", "ethical hacking"],
    ["Cryptography", "crypto engineering"],
    "Network security",
    ["Identity & access management", "iam", "auth", "authentication"],
    "Privacy engineering",
    "Reverse engineering",
  ],
  "AI & machine learning": [
    ["Machine learning", "ml"],
    ["Deep learning", "neural networks"],
    ["Natural language processing", "nlp"],
    ["Computer vision", "cv", "image recognition"],
    ["LLM applications", "llms", "large language models", "genai", "generative ai", "ai"],
    "Prompt engineering",
    ["Reinforcement learning", "rl"],
    "PyTorch",
    "TensorFlow",
    ["scikit-learn", "sklearn"],
    "MLOps",
    "Recommender systems",
    ["Speech & audio ML", "speech recognition"],
    ["AI agents", "agents"],
    "Fine-tuning",
    ["Retrieval-augmented generation", "rag"],
    "AI evaluation",
  ],
  Data: [
    "Data science",
    ["Data analysis", "data analytics", "analytics"],
    "Data engineering",
    ["Data visualization", "dataviz"],
    "Statistics",
    "Pandas",
    ["Apache Spark", "spark"],
    "Airflow",
    "dbt",
    ["ETL pipelines", "etl"],
    "Tableau",
    "Power BI",
    ["Excel", "spreadsheets", "google sheets"],
    ["A/B testing", "experimentation"],
    ["Business intelligence", "bi"],
    "Web scraping",
    "Econometrics",
    ["Operations research", "optimization"],
  ],
  "Blockchain & Web3": [
    ["Blockchain", "web3"],
    "Smart contracts",
    "Solidity",
    "Ethereum",
    ["DeFi", "decentralized finance"],
  ],
  "Games & 3D": [
    ["Game development", "gamedev"],
    "Unity",
    ["Unreal Engine", "unreal"],
    "Game design",
    ["3D modeling", "3d"],
    "Blender",
    "Computer graphics",
    ["AR/VR", "augmented reality", "virtual reality", "xr"],
    "Shaders",
  ],
  "Hardware & embedded": [
    ["Hardware engineering", "hardware"],
    ["Embedded systems", "embedded", "firmware", "microcontrollers"],
    ["Electrical engineering", "ee"],
    ["PCB design", "pcb", "altium", "kicad"],
    ["Circuit design", "analog design"],
    "FPGA",
    "Verilog",
    "VHDL",
    "Arduino",
    "Raspberry Pi",
    ["IoT", "internet of things"],
    ["Signal processing", "dsp"],
    ["RF engineering", "rf", "antennas"],
    "Power electronics",
  ],
  "Mechanical & robotics": [
    "Robotics",
    ["Mechanical engineering", "meche", "mech e"],
    ["CAD", "solidworks", "fusion 360", "onshape"],
    ["3D printing", "additive manufacturing"],
    "Manufacturing",
    ["Controls engineering", "control systems"],
    ["ROS", "robot operating system"],
    "Mechatronics",
    ["Hardware prototyping", "prototyping"],
    "Aerospace engineering",
    "Materials science",
  ],
  "Bio & health science": [
    ["Biotech", "biotechnology"],
    "Molecular biology",
    "Bioinformatics",
    "Computational biology",
    ["Wet lab research", "wet lab", "lab research"],
    "Chemistry",
    "Chemical engineering",
    ["Biomedical engineering", "bme"],
    "Neuroscience",
    "Clinical research",
    "Genomics",
    "Medical devices",
    "Public health",
    "Pharmacology",
    ["Regulatory affairs", "fda"],
  ],
  "Energy & environment": [
    "Energy systems",
    ["Sustainability analysis", "life cycle assessment", "lca"],
    "Climate modeling",
    "Civil engineering",
    "Environmental engineering",
    "Urban planning",
    ["GIS", "mapping", "geospatial"],
  ],
  Product: [
    ["Product management", "pm", "product manager"],
    "Product strategy",
    "Roadmapping",
    "Technical product management",
    "Product analytics",
    ["No-code tools", "no code", "nocode", "bubble", "webflow"],
    ["User interviews", "customer discovery"],
  ],
  Design: [
    ["Product design", "ui/ux design", "ui/ux"],
    ["UI design", "ui", "interface design"],
    ["UX design", "ux", "user experience"],
    ["UX research", "user research", "usability testing"],
    "Interaction design",
    "Visual design",
    "Graphic design",
    ["Brand design", "branding", "brand identity", "logo design"],
    "Figma",
    ["Motion design", "animation"],
    "Illustration",
    "Design systems",
    "Typography",
    "Industrial design",
    ["Wireframing", "mockups"],
  ],
  "Media & arts": [
    "Photography",
    "Video editing",
    ["Video production", "filmmaking"],
    "Music production",
    ["Audio engineering", "sound design"],
    ["Content creation", "youtube", "tiktok", "creator"],
    "Podcasting",
  ],
  Business: [
    ["Business development", "bd", "bizdev"],
    "Strategy",
    "Consulting",
    "Market research",
    "Competitive analysis",
    "Business model design",
    "Project management",
    ["Operations", "ops"],
    ["Supply chain", "logistics"],
    "Procurement",
    "Customer success",
    "Customer support",
    "Partnerships",
    ["Fundraising", "venture capital", "raising money", "investor relations"],
    "Pitching",
  ],
  Sales: [
    "Sales",
    ["B2B sales", "enterprise sales"],
    ["Cold outreach", "cold email", "prospecting"],
    "Account management",
    "Sales operations",
    "Negotiation",
    ["CRM", "salesforce", "hubspot"],
    "Lead generation",
  ],
  "Marketing & growth": [
    "Marketing",
    ["Growth", "growth hacking"],
    "Digital marketing",
    "Content marketing",
    ["Social media marketing", "social media"],
    ["SEO", "search engine optimization"],
    ["Paid ads", "sem", "google ads", "facebook ads", "ppc"],
    "Email marketing",
    ["Community building", "community"],
    "Influencer marketing",
    "Copywriting",
    ["Public relations", "pr", "press"],
    ["Event planning", "events"],
    "Brand strategy",
    "Product marketing",
    "Marketing analytics",
    ["Go-to-market strategy", "gtm", "go to market"],
  ],
  "Finance & legal": [
    "Finance",
    ["Accounting", "bookkeeping"],
    "Financial modeling",
    "Valuation",
    "Economics",
    ["Quantitative finance", "quant"],
    ["Legal", "law"],
    "Contracts",
    ["Intellectual property", "ip", "patents"],
    "Compliance",
    ["Policy analysis", "public policy"],
  ],
  "Writing & communication": [
    "Writing",
    ["Technical writing", "documentation", "docs"],
    "Grant writing",
    "Storytelling",
    "Editing",
    "Public speaking",
    "Translation",
    "Journalism",
  ],
  "People & leadership": [
    "Leadership",
    ["Team management", "people management"],
    ["Recruiting", "hiring"],
    "Mentoring",
    ["Teaching", "tutoring"],
    "Facilitation",
    ["People operations", "hr", "human resources"],
    "Curriculum design",
  ],
});

export const INTERESTS = new Catalogue({
  "Climate & energy": [
    ["Climate", "climate tech", "climate change"],
    "Energy",
    ["Renewable energy", "renewables", "solar", "wind", "clean energy"],
    ["Carbon removal", "carbon capture"],
    ["Batteries & storage", "batteries", "energy storage"],
    "Sustainability",
    ["Circular economy", "recycling"],
    "Water",
    ["Agriculture", "agtech", "farming"],
    ["Food", "food tech"],
    ["Alternative proteins", "plant-based"],
    "Oceans",
  ],
  Health: [
    ["Health", "healthcare", "health tech", "healthtech", "digital health"],
    "Mental health",
    "Medical devices",
    ["Biotech", "biotechnology"],
    "Drug discovery",
    "Genomics",
    ["Fitness", "wellness"],
    "Nutrition",
    ["Elder care", "aging"],
    ["Women's health", "femtech"],
    ["Accessibility", "disability"],
    "Neurotech",
  ],
  Finance: [
    "Fintech",
    "Personal finance",
    "Payments",
    ["Crypto & Web3", "crypto", "web3", "blockchain"],
    ["Insurance", "insurtech"],
    "Investing",
    ["Financial inclusion", "banking access"],
    ["Real estate", "proptech"],
  ],
  "Software & AI": [
    ["AI tools", "ai", "artificial intelligence", "generative ai"],
    ["Developer tools", "devtools"],
    "Data tools",
    "Productivity",
    "Open source",
    ["Security & privacy", "cybersecurity", "privacy"],
    "No-code",
    ["Enterprise software", "b2b saas", "saas"],
    "Automation",
    "AI safety",
  ],
  "Deep tech": [
    "Robotics",
    "Hardware",
    ["Space", "aerospace"],
    "Quantum computing",
    ["Semiconductors", "chips"],
    ["AR/VR", "xr", "virtual reality", "augmented reality"],
    ["Autonomous vehicles", "self-driving"],
    ["Smart home", "iot"],
    "Scientific research",
  ],
  "Education & work": [
    ["Education", "edtech"],
    "Future of work",
    ["Careers", "career development"],
    ["HR tech", "recruiting"],
    "Lifelong learning",
    ["Kids & families", "parenting"],
    ["Student life", "campus"],
  ],
  Society: [
    "Social impact",
    ["Civic tech", "govtech"],
    "Nonprofits",
    ["Policy", "public policy"],
    "Legal tech",
    "Housing",
    ["Journalism & news", "news", "media"],
    ["Elections & democracy", "democracy"],
    ["Humanitarian aid", "disaster relief"],
    "Global development",
    "Immigration",
    ["Diversity & inclusion", "dei"],
  ],
  "Consumer & culture": [
    ["Consumer apps", "consumer"],
    ["E-commerce", "ecommerce", "retail"],
    "Marketplaces",
    "Creator economy",
    "Social media",
    ["Dating & relationships", "dating"],
    "Travel",
    "Fashion",
    "Beauty",
    "Sports",
    ["Games", "gaming", "video games"],
    "Music",
    ["Film & TV", "film", "movies"],
    ["Art & design", "art"],
    ["Books & writing", "books", "reading"],
    "Pets",
    "Events",
  ],
  "Cities & industry": [
    ["Mobility", "transportation", "transit"],
    ["Electric vehicles", "ev", "evs"],
    "Logistics",
    ["Smart cities", "urban tech"],
    ["Construction", "contech"],
    "Manufacturing",
    "Supply chain",
  ],
});

/** Hours per week, as ranges. A profile stores `value`; an "at least" preference stores `min`. */
export const HOURS: readonly { label: string; min: number; value: number }[] = [
  { label: "Less than 6", min: 0, value: 3 },
  { label: "6–10", min: 6, value: 8 },
  { label: "11–15", min: 11, value: 13 },
  { label: "16–20", min: 16, value: 18 },
  { label: "21–30", min: 21, value: 25 },
  { label: "More than 30", min: 31, value: 35 },
];

/** The range any stored number of hours falls in (older profiles stored exact numbers). */
export function hoursRange(hours: number): (typeof HOURS)[number] {
  let found = HOURS[0]!;
  for (const range of HOURS) if (hours >= range.min) found = range;
  return found;
}
