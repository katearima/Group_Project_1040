/**
 * Sample people for `bun run seed`. Fictional students around Boston, mixed across roles, schools,
 * skills, and interests so Discover has a believable range to rank. Usernames start with a first
 * name; none matches anyone real.
 */

export type Role = "FOUNDER" | "BUILDER" | "BOTH";

export interface SeedPerson {
  username: string;
  name: string;
  role: Role;
  university: string;
  major: string;
  graduationYear: number;
  skills: string[];
  interests: string[];
  experience: string;
  campus: Campus;
  availability: number;
  /** Required for FOUNDER and BOTH. */
  pitch?: string;
  /** A figure and color from `src/concepts/portraits.ts`; without one the default figure shows. */
  avatar?: { figure: string; color: string };
}

/** The "about you" extras (Introducing). No links: invented URLs could point at real people. */
export interface SeedAbout {
  pronouns: string;
  languages: string[];
  prompts: { prompt: string; answer: string }[];
  commitment: "NONE" | "SIDE_PROJECT" | "PART_TIME" | "FULL_TIME";
  start: "NONE" | "NOW" | "THIS_SEMESTER" | "NEXT_SEMESTER" | "SUMMER";
  stage: "NONE" | "IDEA" | "PROTOTYPE" | "LAUNCHED";
}

const about = (
  pronouns: string,
  languages: string[],
  commitment: SeedAbout["commitment"],
  start: SeedAbout["start"],
  stage: SeedAbout["stage"],
  ...prompts: [string, string][]
): SeedAbout => ({ pronouns, languages, commitment, start, stage, prompts: prompts.map(([prompt, answer]) => ({ prompt, answer })) });

/** Introductions by username; everyone in PEOPLE has one. */
export const ABOUT: Record<string, SeedAbout> = {
  lena_o: about("she/her", ["English", "Spanish"], "PART_TIME", "THIS_SEMESTER", "PROTOTYPE",
    ["cant-stop-thinking", "How much water small farms waste because they can't measure soil moisture cheaply."],
    ["ideal-teammate", "Someone who loves soldering at 1am as much as I do."]),
  jonah_a: about("he/him", ["English", "Yoruba"], "FULL_TIME", "SUMMER", "IDEA",
    ["ask-me-about", "Why most savings apps quietly fail people with irregular income."]),
  sofia_m: about("she/her", ["English", "Spanish", "Portuguese"], "PART_TIME", "NOW", "IDEA",
    ["happiest-when", "A patient tells me they finally understood their care plan."],
    ["ideal-teammate", "A builder who wants to sit in on real hospital discharges with me."]),
  omar_h: about("he/him", ["English", "Arabic", "French"], "SIDE_PROJECT", "NOW", "PROTOTYPE",
    ["superpower", "Getting the first 100 customers before the product is ready."]),
  grace_l: about("she/her", ["English", "Mandarin"], "PART_TIME", "NEXT_SEMESTER", "IDEA",
    ["proud-project", "A geometry unit that took my students from 40% to 85% on the final."],
    ["learning-now", "How large language models can give hints without giving answers away."]),
  daniel_c: about("he/him", ["English", "Hebrew"], "SIDE_PROJECT", "THIS_SEMESTER", "IDEA",
    ["cant-stop-thinking", "Experiments that stall for a week because one reagent ran out."]),
  amara_n: about("she/her", ["English", "Igbo"], "PART_TIME", "THIS_SEMESTER", "PROTOTYPE",
    ["ask-me-about", "Running workshops that make budgeting feel less scary."],
    ["ideal-teammate", "A mobile builder who's patient with user feedback."]),
  lucas_b: about("he/him", ["English", "French"], "SIDE_PROJECT", "NEXT_SEMESTER", "IDEA",
    ["happiest-when", "A neighbor shows up to a council meeting because they actually knew about it."]),
  kai_t: about("he/him", ["English", "Japanese"], "PART_TIME", "NOW", "PROTOTYPE",
    ["superpower", "Making slow databases fast."],
    ["ideal-teammate", "A founder with a clear problem and real users to talk to."]),
  noor_r: about("she/her", ["English", "Bengali"], "PART_TIME", "THIS_SEMESTER", "PROTOTYPE",
    ["proud-project", "Firmware that kept our solar car's battery pack alive for 300 miles."]),
  ethan_b: about("he/him", ["English"], "FULL_TIME", "SUMMER", "PROTOTYPE",
    ["ask-me-about", "Shipping a mobile app in a weekend, then rewriting it properly."]),
  maria_r: about("she/her", ["English", "Italian"], "PART_TIME", "NEXT_SEMESTER", "IDEA",
    ["learning-now", "How to evaluate medical NLP models fairly across hospitals."],
    ["ideal-teammate", "Someone who cares about the data as much as the demo."]),
  sam_o: about("they/them", ["English"], "SIDE_PROJECT", "NOW", "NONE",
    ["happiest-when", "A screen reader user says our app just works."]),
  hana_k: about("she/her", ["English", "Korean"], "PART_TIME", "THIS_SEMESTER", "PROTOTYPE",
    ["superpower", "Turning 40 interviews into one clear insight."]),
  arjun_m: about("he/him", ["English", "Hindi"], "PART_TIME", "NOW", "IDEA",
    ["ask-me-about", "Retrieval-augmented generation, and when not to use it."],
    ["proud-project", "A course-notes search engine 800 classmates used during finals."]),
  zoe_w: about("she/her", ["English"], "PART_TIME", "THIS_SEMESTER", "PROTOTYPE",
    ["ideal-teammate", "A founder who writes things down and replies to messages."]),
  diego_a: about("he/him", ["English", "Spanish"], "SIDE_PROJECT", "NEXT_SEMESTER", "PROTOTYPE",
    ["learning-now", "Low-power Bluetooth and battery chemistry."]),
  fatima_z: about("she/her", ["English", "Arabic", "French"], "SIDE_PROJECT", "NOW", "LAUNCHED",
    ["proud-project", "A checkout page that took our campus bakery from cash-only to online orders."]),
  ben_c: about("he/him", ["English"], "PART_TIME", "THIS_SEMESTER", "IDEA",
    ["ask-me-about", "Messy public data and how to make it tell the truth."]),
  isla_m: about("she/her", ["English", "Irish"], "SIDE_PROJECT", "SUMMER", "IDEA",
    ["cant-stop-thinking", "How much lab time is lost to copy-pasting between spreadsheets."]),
  yusuf_d: about("he/him", ["English", "Turkish"], "FULL_TIME", "SUMMER", "PROTOTYPE",
    ["superpower", "Keeping systems up when traffic jumps tenfold."]),
  priya_i: about("she/her", ["English", "Tamil"], "PART_TIME", "NOW", "PROTOTYPE",
    ["cant-stop-thinking", "Community health workers spending more time on forms than on patients."],
    ["ideal-teammate", "A builder who's happy to test with real clinics."]),
  mateo_s: about("he/him", ["English", "Portuguese", "Spanish"], "PART_TIME", "THIS_SEMESTER", "PROTOTYPE",
    ["happiest-when", "Two musicians who've never met finish a track together."]),
  elena_p: about("she/her", ["English", "Romanian"], "SIDE_PROJECT", "NEXT_SEMESTER", "IDEA",
    ["ask-me-about", "Why most carbon offsets are hard to trust."]),
  ruth_m: about("she/her", ["English", "Twi"], "PART_TIME", "NEXT_SEMESTER", "IDEA",
    ["ideal-teammate", "Someone who builds with care, because the people using this are struggling."]),
};

type Campus = "MIT" | "Harvard" | "Northeastern" | "BU" | "Tufts" | "Wellesley";

/** Same places the profile form offers. */
export const CAMPUSES: Record<Campus, { location: string; latitude: number; longitude: number }> = {
  MIT: { location: "MIT campus", latitude: 42.3601, longitude: -71.0942 },
  Harvard: { location: "Harvard campus", latitude: 42.377, longitude: -71.1167 },
  Northeastern: { location: "Northeastern campus", latitude: 42.3398, longitude: -71.0892 },
  BU: { location: "BU campus", latitude: 42.3505, longitude: -71.1054 },
  Tufts: { location: "Tufts campus", latitude: 42.4075, longitude: -71.119 },
  Wellesley: { location: "Wellesley campus", latitude: 42.2936, longitude: -71.3056 },
};

const UNIVERSITY: Record<Campus, string> = {
  MIT: "MIT",
  Harvard: "Harvard",
  Northeastern: "Northeastern",
  BU: "Boston University",
  Tufts: "Tufts",
  Wellesley: "Wellesley",
};

function person(campus: Campus, rest: Omit<SeedPerson, "campus" | "university">): SeedPerson {
  return { campus, university: UNIVERSITY[campus], ...rest };
}

export const PEOPLE: readonly SeedPerson[] = [
  // Founders
  person("MIT", {
    username: "lena_o", name: "Lena Ortiz", role: "FOUNDER", major: "Mechanical Engineering", graduationYear: 2027,
    skills: ["hardware", "product design", "operations"], interests: ["climate", "energy", "hardware"],
    experience: "Built a solar-powered water sensor for a D-Lab project; interned at a battery startup.",
    availability: 15, pitch: "Cheap soil-moisture sensors that tell small farms exactly when to water. Looking for someone strong in embedded systems.",
    avatar: { figure: "ponytail", color: "#e8552e" },
  }),
  person("Harvard", {
    username: "jonah_a", name: "Jonah Adeyemi", role: "FOUNDER", major: "Economics", graduationYear: 2026,
    skills: ["sales", "finance", "operations"], interests: ["fintech", "social impact"],
    experience: "Ran the Harvard student credit union's outreach; summer analyst at a community bank.",
    availability: 20, pitch: "A savings app that rounds up gig-worker payouts into an emergency fund. Need a mobile engineer.",
    avatar: { figure: "short+glasses", color: "#1f3fbf" },
  }),
  person("Northeastern", {
    username: "sofia_m", name: "Sofia Marín", role: "FOUNDER", major: "Health Sciences", graduationYear: 2027,
    skills: ["UX research", "operations", "writing"], interests: ["health", "accessibility"],
    experience: "Co-op at a Boston hospital patient-experience team; volunteer EMT.",
    availability: 12, pitch: "Discharge instructions patients actually understand: plain-language, translated, with reminders. Looking for a full-stack builder.",
    avatar: { figure: "long", color: "#d59bd6" },
  }),
  person("BU", {
    username: "omar_h", name: "Omar Haddad", role: "FOUNDER", major: "Business Administration", graduationYear: 2026,
    skills: ["marketing", "growth", "sales"], interests: ["food", "creator economy"],
    experience: "Grew a campus food-pop-up Instagram to 8k followers; marketing intern at a meal-kit company.",
    availability: 18, pitch: "A marketplace for student home cooks to sell weekly meal plans to busy classmates. Need a builder for payments and ordering.",
    avatar: { figure: "side-part", color: "#f2c94c" },
  }),
  person("Tufts", {
    username: "grace_l", name: "Grace Liu", role: "FOUNDER", major: "Education", graduationYear: 2027,
    skills: ["product design", "writing", "UX research"], interests: ["education", "AI tools"],
    experience: "Taught middle-school math through Breakthrough; designed a tutoring curriculum.",
    availability: 10, pitch: "An AI practice partner that gives middle schoolers hints instead of answers. Looking for an ML engineer.",
    avatar: { figure: "bun+glasses", color: "#afcfe6" },
  }),
  person("MIT", {
    username: "daniel_c", name: "Daniel Cohen", role: "FOUNDER", major: "Chemical Engineering", graduationYear: 2028,
    skills: ["data science", "biotech", "operations"], interests: ["biotech", "health", "climate"],
    experience: "Undergrad researcher in a protein-engineering lab; iGEM team member.",
    availability: 8, pitch: "Lab-inventory tracking that predicts reagent shortages before experiments stall. Need a backend engineer.",
  }),
  person("Wellesley", {
    username: "amara_n", name: "Amara Nwosu", role: "FOUNDER", major: "Computer Science and Economics", graduationYear: 2027,
    skills: ["product design", "finance", "frontend"], interests: ["fintech", "education"],
    experience: "Founded Wellesley's personal-finance workshop series; PM intern at a payments company.",
    availability: 15, pitch: "Financial literacy as short weekly challenges for first-generation college students. Looking for a mobile builder.",
    avatar: { figure: "headwrap", color: "#9b4fa0" },
  }),
  person("Harvard", {
    username: "lucas_b", name: "Lucas Bernard", role: "FOUNDER", major: "Government", graduationYear: 2026,
    skills: ["writing", "sales", "growth"], interests: ["civic tech", "social impact"],
    experience: "Organized voter-registration drives; interned with the city of Cambridge's digital services team.",
    availability: 12, pitch: "A tool that turns city council agendas into plain-English alerts for each neighborhood. Need a data/backend builder.",
    avatar: { figure: "short", color: "#e8552e" },
  }),

  // Builders
  person("MIT", {
    username: "kai_t", name: "Kai Tanaka", role: "BUILDER", major: "Computer Science", graduationYear: 2027,
    skills: ["backend", "software engineering", "data science"], interests: ["climate", "data tools"],
    experience: "Backend intern at a logistics startup (Go, Postgres); TA for 6.1020.",
    availability: 15, avatar: { figure: "short", color: "#afcfe6" },
  }),
  person("MIT", {
    username: "noor_r", name: "Noor Rahman", role: "BUILDER", major: "Electrical Engineering", graduationYear: 2026,
    skills: ["embedded systems", "hardware", "software engineering"], interests: ["climate", "hardware", "robotics"],
    experience: "Built firmware for the MIT Solar Electric Vehicle Team; PCB design.",
    availability: 10, avatar: { figure: "headwrap+glasses", color: "#1f3fbf" },
  }),
  person("Northeastern", {
    username: "ethan_b", name: "Ethan Brooks", role: "BUILDER", major: "Computer Science", graduationYear: 2027,
    skills: ["mobile", "frontend", "software engineering"], interests: ["fintech", "games"],
    experience: "Two co-ops building React Native apps; shipped a habit tracker with 2k users.",
    availability: 20, avatar: { figure: "curly", color: "#e8552e" },
  }),
  person("BU", {
    username: "maria_r", name: "Maria Rossi", role: "BUILDER", major: "Data Science", graduationYear: 2027,
    skills: ["machine learning", "data science", "backend"], interests: ["health", "AI tools"],
    experience: "Research assistant on clinical NLP; Kaggle competitions; Python and PyTorch.",
    availability: 12, avatar: { figure: "long+glasses", color: "#d59bd6" },
  }),
  person("Harvard", {
    username: "sam_o", name: "Sam Okoro", role: "BUILDER", major: "Computer Science", graduationYear: 2028,
    skills: ["frontend", "product design", "software engineering"], interests: ["education", "accessibility"],
    experience: "Built the accessibility audit tool for a Harvard student org; loves design systems.",
    availability: 8,
  }),
  person("Tufts", {
    username: "hana_k", name: "Hana Kim", role: "BUILDER", major: "Human Factors Engineering", graduationYear: 2026,
    skills: ["UX research", "product design", "frontend"], interests: ["health", "accessibility", "education"],
    experience: "UX intern at a health-tech company; ran 40+ usability sessions.",
    availability: 15, avatar: { figure: "bun", color: "#f2c94c" },
  }),
  person("MIT", {
    username: "arjun_m", name: "Arjun Mehta", role: "BUILDER", major: "Computer Science and AI", graduationYear: 2027,
    skills: ["machine learning", "backend", "software engineering"], interests: ["AI tools", "education"],
    experience: "Fine-tuned tutoring models in a CSAIL UROP; built a RAG search engine for course notes.",
    availability: 18, avatar: { figure: "side-part+glasses", color: "#9b4fa0" },
  }),
  person("Wellesley", {
    username: "zoe_w", name: "Zoe Williams", role: "BUILDER", major: "Computer Science", graduationYear: 2027,
    skills: ["mobile", "backend", "software engineering"], interests: ["fintech", "social impact"],
    experience: "iOS intern at a neobank; built a SwiftUI app for Wellesley's dining hall menus.",
    availability: 12, avatar: { figure: "ponytail+glasses", color: "#1f3fbf" },
  }),
  person("Northeastern", {
    username: "diego_a", name: "Diego Álvarez", role: "BUILDER", major: "Computer Engineering", graduationYear: 2026,
    skills: ["embedded systems", "hardware", "mobile"], interests: ["hardware", "mobility", "climate"],
    experience: "Co-op on e-bike battery firmware; Bluetooth companion apps.",
    availability: 15, avatar: { figure: "short", color: "#f2c94c" },
  }),
  person("BU", {
    username: "fatima_z", name: "Fatima Zahra", role: "BUILDER", major: "Computer Science", graduationYear: 2028,
    skills: ["frontend", "backend", "software engineering"], interests: ["food", "creator economy", "social impact"],
    experience: "Full-stack projects with Vue and Node; built a Stripe checkout for a campus bakery.",
    availability: 10,
  }),
  person("Harvard", {
    username: "ben_c", name: "Ben Carter", role: "BUILDER", major: "Statistics", graduationYear: 2027,
    skills: ["data science", "backend", "machine learning"], interests: ["civic tech", "data tools"],
    experience: "Scraped and cleaned Massachusetts open-data sets for a policy lab; dashboards in D3.",
    availability: 10, avatar: { figure: "bald+glasses", color: "#afcfe6" },
  }),
  person("Tufts", {
    username: "isla_m", name: "Isla Morgan", role: "BUILDER", major: "Biomedical Engineering", graduationYear: 2027,
    skills: ["data science", "biotech", "software engineering"], interests: ["biotech", "health"],
    experience: "Wrote analysis pipelines for a tissue-engineering lab; Python and R.",
    availability: 8, avatar: { figure: "curly+glasses", color: "#d59bd6" },
  }),
  person("MIT", {
    username: "yusuf_d", name: "Yusuf Demir", role: "BUILDER", major: "Computer Science", graduationYear: 2026,
    skills: ["backend", "software engineering", "operations"], interests: ["fintech", "data tools"],
    experience: "Infrastructure intern at a payments company; Kubernetes, Postgres, Kafka.",
    availability: 20, avatar: { figure: "short+glasses", color: "#e8552e" },
  }),

  // Both
  person("MIT", {
    username: "priya_i", name: "Priya Iyer", role: "BOTH", major: "Computer Science", graduationYear: 2027,
    skills: ["machine learning", "product design", "software engineering"], interests: ["health", "AI tools"],
    experience: "Built a symptom-triage chatbot at HackMIT (won best health hack); ML intern.",
    availability: 15, pitch: "Voice notes to structured clinic intake forms for community health workers. Open to joining other health startups too.",
    avatar: { figure: "long", color: "#9b4fa0" },
  }),
  person("Northeastern", {
    username: "mateo_s", name: "Mateo Silva", role: "BOTH", major: "Computer Science and Design", graduationYear: 2026,
    skills: ["frontend", "product design", "growth"], interests: ["creator economy", "music", "games"],
    experience: "Freelance web designer for local musicians; built a beat-sharing app.",
    availability: 18, pitch: "A collaboration space where student musicians split royalties automatically. Happy to build for others too.",
    avatar: { figure: "curly", color: "#afcfe6" },
  }),
  person("Harvard", {
    username: "elena_p", name: "Elena Popescu", role: "BOTH", major: "Applied Mathematics", graduationYear: 2027,
    skills: ["data science", "finance", "backend"], interests: ["fintech", "climate"],
    experience: "Quant research intern; built a carbon-credit price model for a class project.",
    availability: 12, pitch: "Transparent carbon-offset ratings for small businesses. Also glad to join a fintech team as a builder.",
    avatar: { figure: "bun", color: "#1f3fbf" },
  }),
  person("Wellesley", {
    username: "ruth_m", name: "Ruth Mensah", role: "BOTH", major: "Neuroscience", graduationYear: 2028,
    skills: ["UX research", "writing", "frontend"], interests: ["health", "education", "accessibility"],
    experience: "Peer counselor; built a mood-journal prototype in a Wellesley HCI class.",
    availability: 10, pitch: "A peer-support check-in app for college students, built with campus counseling centers.",
  }),
];
