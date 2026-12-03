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
  /** Where they are: a listed campus, or another preset place (`place` wins). */
  campus?: Campus;
  place?: { location: string; latitude: number; longitude: number };
  availability: number;
  /** Required for FOUNDER and BOTH. */
  pitch?: string;
  /** Founders only: the skills their team needs. */
  neededSkills?: string[];
  /** Founders only. No deck links: invented URLs could point at real sites. */
  pitchDetails?: { problem: string; solution: string; traction: string; teamSize: number; rolesOpen: string[] };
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
  workMode?: "NONE" | "IN_PERSON" | "HYBRID" | "REMOTE";
  compensation?: "NONE" | "EQUITY" | "PAID" | "UNPAID" | "CREDIT" | "OPEN";
  favorites?: { favorite: string; answer: string }[];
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

/** How and for what each person wants to work, added to their introduction. */
const WORK_STYLE: Record<string, [NonNullable<SeedAbout["workMode"]>, NonNullable<SeedAbout["compensation"]>]> = {
  lena_o: ["HYBRID", "EQUITY"], jonah_a: ["REMOTE", "EQUITY"], sofia_m: ["IN_PERSON", "OPEN"], omar_h: ["IN_PERSON", "PAID"],
  grace_l: ["HYBRID", "CREDIT"], daniel_c: ["IN_PERSON", "CREDIT"], amara_n: ["REMOTE", "EQUITY"], lucas_b: ["HYBRID", "UNPAID"],
  kai_t: ["HYBRID", "EQUITY"], noor_r: ["IN_PERSON", "OPEN"], ethan_b: ["REMOTE", "PAID"], maria_r: ["HYBRID", "CREDIT"],
  sam_o: ["REMOTE", "UNPAID"], hana_k: ["HYBRID", "OPEN"], arjun_m: ["IN_PERSON", "EQUITY"], zoe_w: ["REMOTE", "PAID"],
  diego_a: ["IN_PERSON", "OPEN"], fatima_z: ["HYBRID", "PAID"], ben_c: ["REMOTE", "CREDIT"], isla_m: ["IN_PERSON", "CREDIT"],
  yusuf_d: ["REMOTE", "EQUITY"], priya_i: ["HYBRID", "EQUITY"], mateo_s: ["REMOTE", "OPEN"], elena_p: ["HYBRID", "EQUITY"],
  ruth_m: ["IN_PERSON", "UNPAID"],
};
/** Up to three favorites each (ids from `FAVORITES` in `src/concepts/prompts.ts`). */
const FAVORITE_THINGS: Record<string, [string, string][]> = {
  lena_o: [["food", "Elote"], ["podcast", "How I Built This"], ["drink", "Horchata"]],
  jonah_a: [["song", "Essence by Wizkid"], ["sports-team", "Arsenal"], ["food", "Jollof rice"]],
  sofia_m: [["book", "Being Mortal"], ["drink", "Cortado"], ["movie", "Coco"]],
  omar_h: [["local-restaurant", "The falafel cart by the Pru"], ["food", "Shawarma"], ["tv-show", "The Bear"]],
  grace_l: [["book", "Mindstorms"], ["game", "Codenames"], ["drink", "Bubble tea"]],
  daniel_c: [["podcast", "Radiolab"], ["movie-genre", "Sci-fi"], ["food", "Shakshuka"]],
  amara_n: [["artist", "Burna Boy"], ["food", "Suya"], ["tv-show", "Abbott Elementary"]],
  lucas_b: [["book", "The Power Broker"], ["sports-team", "Red Sox"], ["drink", "Cold brew"]],
  kai_t: [["game", "Factorio"], ["food", "Ramen"], ["song", "Plastic Love by Mariya Takeuchi"]],
  noor_r: [["movie", "Interstellar"], ["food", "Biryani"], ["game", "Kerbal Space Program"]],
  ethan_b: [["sports-team", "Celtics"], ["artist", "Kendrick Lamar"], ["food", "Steak"]],
  maria_r: [["food", "Cacio e pepe"], ["podcast", "Hard Fork"], ["movie-genre", "Mystery"]],
  sam_o: [["game", "Celeste"], ["book", "The Left Hand of Darkness"], ["drink", "Chai"]],
  hana_k: [["tv-show", "Severance"], ["food", "Tteokbokki"], ["artist", "NewJeans"]],
  arjun_m: [["song", "Can't Tell Me Nothing by Kanye West"], ["food", "Dosa"], ["artist", "Kanye West"]],
  zoe_w: [["podcast", "Acquired"], ["drink", "Iced oat latte"], ["movie", "Everything Everywhere All at Once"]],
  diego_a: [["sports-team", "Real Madrid"], ["food", "Tacos al pastor"], ["movie-genre", "Action"]],
  fatima_z: [["food", "Tagine"], ["local-restaurant", "The bakery near Kenmore"], ["book", "Atomic Habits"]],
  ben_c: [["game", "Catan"], ["podcast", "Freakonomics Radio"], ["drink", "Root beer"]],
  isla_m: [["book", "The Gene"], ["drink", "Earl Grey"], ["movie-genre", "Documentary"]],
  yusuf_d: [["food", "Iskender kebab"], ["game", "Chess"], ["song", "Bohemian Rhapsody by Queen"]],
  priya_i: [["artist", "A. R. Rahman"], ["food", "Pani puri"], ["tv-show", "Grey's Anatomy"]],
  mateo_s: [["artist", "Bad Bunny"], ["song", "Titi Me Pregunto by Bad Bunny"], ["food", "Feijoada"]],
  elena_p: [["book", "Thinking, Fast and Slow"], ["drink", "Espresso"], ["movie", "The Big Short"]],
  ruth_m: [["podcast", "Hidden Brain"], ["food", "Waakye"], ["song", "Golden Hour by JVKE"]],
};
for (const [username, things] of Object.entries(FAVORITE_THINGS)) {
  const intro = ABOUT[username];
  if (intro) intro.favorites = things.map(([favorite, answer]) => ({ favorite, answer }));
}
for (const [username, [workMode, compensation]] of Object.entries(WORK_STYLE)) {
  const intro = ABOUT[username];
  if (intro) Object.assign(intro, { workMode, compensation });
}

export type Campus = "MIT" | "Harvard" | "Northeastern" | "BU" | "Tufts" | "Wellesley" | "BC";

/** Same places the profile form offers. */
export const CAMPUSES: Record<Campus, { location: string; latitude: number; longitude: number }> = {
  MIT: { location: "MIT campus", latitude: 42.3601, longitude: -71.0942 },
  Harvard: { location: "Harvard campus", latitude: 42.377, longitude: -71.1167 },
  Northeastern: { location: "Northeastern campus", latitude: 42.3398, longitude: -71.0892 },
  BU: { location: "BU campus", latitude: 42.3505, longitude: -71.1054 },
  Tufts: { location: "Tufts campus", latitude: 42.4075, longitude: -71.119 },
  Wellesley: { location: "Wellesley campus", latitude: 42.2936, longitude: -71.3056 },
  BC: { location: "Boston College campus", latitude: 42.3355, longitude: -71.1685 },
};

const UNIVERSITY: Record<Campus, string> = {
  MIT: "MIT",
  Harvard: "Harvard",
  Northeastern: "Northeastern",
  BU: "Boston University",
  Tufts: "Tufts",
  Wellesley: "Wellesley",
  BC: "Boston College",
};

function person(campus: Campus, rest: Omit<SeedPerson, "campus" | "university">): SeedPerson {
  return { campus, university: UNIVERSITY[campus], ...rest };
}

export const PEOPLE: readonly SeedPerson[] = [
  // Founders
  person("MIT", {
    username: "lena_o", name: "Lena Ortiz", role: "FOUNDER", major: "Mechanical Engineering", graduationYear: 2027,
    skills: ["Hardware prototyping", "Product design", "Operations"], interests: ["Climate", "Agriculture", "Hardware"],
    experience: "Built a solar-powered water sensor for a D-Lab project; interned at a battery startup.",
    availability: 13, pitch: "Cheap soil-moisture sensors that tell small farms exactly when to water. Looking for someone strong in embedded systems.",
    avatar: { figure: "ponytail", color: "#e8552e" },
    neededSkills: ["Embedded systems", "PCB design", "Mobile development"],
    pitchDetails: {
      problem: "Small farms over-water by up to 30% because soil moisture is expensive to measure, so they guess.",
      solution: "A $20 probe that reads soil moisture every hour and texts the farmer when a field actually needs water.",
      traction: "Working prototype from a D-Lab project; three farms in western Massachusetts agreed to a spring pilot.",
      teamSize: 1, rolesOpen: ["Embedded engineer", "Mobile developer"],
    },
  }),
  person("Harvard", {
    username: "jonah_a", name: "Jonah Adeyemi", role: "FOUNDER", major: "Economics", graduationYear: 2026,
    skills: ["Sales", "Financial modeling", "Operations"], interests: ["Fintech", "Social impact"],
    experience: "Ran the Harvard student credit union's outreach; summer analyst at a community bank.",
    availability: 18, pitch: "A savings app that rounds up gig-worker payouts into an emergency fund. Need a mobile engineer.",
    avatar: { figure: "short+glasses", color: "#1f3fbf" },
    neededSkills: ["React Native", "Backend development", "Payments integration"],
    pitchDetails: {
      problem: "Gig workers get paid in irregular bursts, so one slow week can mean a missed rent payment.",
      solution: "An app that rounds up every payout into an emergency fund and smooths withdrawals across slow weeks.",
      traction: "Interviewed 45 rideshare and delivery drivers; 120 people on the waitlist.",
      teamSize: 1, rolesOpen: ["Mobile engineer"],
    },
  }),
  person("Northeastern", {
    username: "sofia_m", name: "Sofia Marín", role: "FOUNDER", major: "Health Sciences", graduationYear: 2027,
    skills: ["UX research", "Operations", "Writing"], interests: ["Health", "Accessibility"],
    experience: "Co-op at a Boston hospital patient-experience team; volunteer EMT.",
    availability: 13, pitch: "Discharge instructions patients actually understand: plain-language, translated, with reminders. Looking for a full-stack builder.",
    avatar: { figure: "long", color: "#d59bd6" },
    neededSkills: ["Full-stack development", "Natural language processing", "Web accessibility"],
    pitchDetails: {
      problem: "Patients leave the hospital with pages of jargon, and many are readmitted because they misread their care plan.",
      solution: "Discharge instructions rewritten in plain language, translated, and turned into day-by-day reminders.",
      traction: "A nurse manager wants to try it on one unit; 20 patient interviews done.",
      teamSize: 2, rolesOpen: ["Full-stack developer"],
    },
  }),
  person("BU", {
    username: "omar_h", name: "Omar Haddad", role: "FOUNDER", major: "Business Administration", graduationYear: 2026,
    skills: ["Marketing", "Growth", "Sales"], interests: ["Food", "Creator economy"],
    experience: "Grew a campus food-pop-up Instagram to 8k followers; marketing intern at a meal-kit company.",
    availability: 18, pitch: "A marketplace for student home cooks to sell weekly meal plans to busy classmates. Need a builder for payments and ordering.",
    avatar: { figure: "side-part", color: "#f2c94c" },
    neededSkills: ["Full-stack development", "Payments integration", "UI design"],
    pitchDetails: {
      problem: "Busy students pay for expensive takeout while talented home cooks nearby have no easy way to sell.",
      solution: "A marketplace where student cooks sell weekly meal plans, with ordering, pickup times, and payments built in.",
      traction: "Four campus pop-ups sold out; 8k followers on the food account.",
      teamSize: 1, rolesOpen: ["Full-stack developer"],
    },
  }),
  person("Tufts", {
    username: "grace_l", name: "Grace Liu", role: "FOUNDER", major: "Education", graduationYear: 2027,
    skills: ["Product design", "Writing", "Curriculum design"], interests: ["Education", "AI tools"],
    experience: "Taught middle-school math through Breakthrough; designed a tutoring curriculum.",
    availability: 8, pitch: "An AI practice partner that gives middle schoolers hints instead of answers. Looking for an ML engineer.",
    avatar: { figure: "bun+glasses", color: "#afcfe6" },
    neededSkills: ["Machine learning", "Natural language processing", "Frontend development"],
    pitchDetails: {
      problem: "Homework apps hand middle schoolers the answer, so they finish faster and learn less.",
      solution: "An AI practice partner that gives one hint at a time and reveals the answer only after a real attempt.",
      traction: "Paper prototype tested with 30 students; two teachers want a classroom pilot.",
      teamSize: 1, rolesOpen: ["ML engineer", "Frontend developer"],
    },
  }),
  person("MIT", {
    username: "daniel_c", name: "Daniel Cohen", role: "FOUNDER", major: "Chemical Engineering", graduationYear: 2028,
    skills: ["Data science", "Biotech", "Operations"], interests: ["Biotech", "Health", "Climate"],
    experience: "Undergrad researcher in a protein-engineering lab; iGEM team member.",
    availability: 8, pitch: "Lab-inventory tracking that predicts reagent shortages before experiments stall. Need a backend engineer.",
    neededSkills: ["Backend development", "PostgreSQL", "Data visualization"],
    pitchDetails: {
      problem: "Experiments stall for a week when one reagent runs out, because labs track stock in shared spreadsheets.",
      solution: "Inventory tracking that learns how fast each lab uses reagents and reorders before they run out.",
      traction: "Two labs in the department use the spreadsheet version; it already saved one stalled run.",
      teamSize: 1, rolesOpen: ["Backend engineer"],
    },
  }),
  person("Wellesley", {
    username: "amara_n", name: "Amara Nwosu", role: "FOUNDER", major: "Computer Science and Economics", graduationYear: 2027,
    skills: ["Product design", "Finance", "Frontend development"], interests: ["Fintech", "Education"],
    experience: "Founded Wellesley's personal-finance workshop series; PM intern at a payments company.",
    availability: 13, pitch: "Financial literacy as short weekly challenges for first-generation college students. Looking for a mobile builder.",
    avatar: { figure: "headwrap", color: "#9b4fa0" },
    neededSkills: ["Mobile development", "React Native", "UI design"],
    pitchDetails: {
      problem: "First-generation students often manage money alone for the first time, with no one to ask.",
      solution: "Short weekly money challenges with friendly nudges and a group leaderboard.",
      traction: "The workshop series reached 200 students; 60 joined a text-message version of the challenges.",
      teamSize: 2, rolesOpen: ["Mobile developer"],
    },
  }),
  person("Harvard", {
    username: "lucas_b", name: "Lucas Bernard", role: "FOUNDER", major: "Government", graduationYear: 2026,
    skills: ["Writing", "Sales", "Growth"], interests: ["Civic tech", "Social impact"],
    experience: "Organized voter-registration drives; interned with the city of Cambridge's digital services team.",
    availability: 13, pitch: "A tool that turns city council agendas into plain-English alerts for each neighborhood. Need a data/backend builder.",
    avatar: { figure: "short", color: "#e8552e" },
    neededSkills: ["Backend development", "Web scraping", "Natural language processing"],
    pitchDetails: {
      problem: "City council agendas are long PDFs, so most residents learn about decisions after they're made.",
      solution: "A tool that reads each agenda and sends plain-English alerts to the neighborhoods it affects.",
      traction: "Hand-written alerts for one Cambridge neighborhood grew to 300 subscribers.",
      teamSize: 1, rolesOpen: ["Data engineer"],
    },
  }),

  // Builders
  person("MIT", {
    username: "kai_t", name: "Kai Tanaka", role: "BUILDER", major: "Computer Science", graduationYear: 2027,
    skills: ["Backend development", "Go", "PostgreSQL", "Data science"], interests: ["Climate", "Data tools"],
    experience: "Backend intern at a logistics startup (Go, Postgres); TA for 6.1020.",
    availability: 13, avatar: { figure: "short", color: "#afcfe6" },
  }),
  person("MIT", {
    username: "noor_r", name: "Noor Rahman", role: "BUILDER", major: "Electrical Engineering", graduationYear: 2026,
    skills: ["Embedded systems", "PCB design", "Hardware engineering", "Software engineering"], interests: ["Climate", "Hardware", "Robotics"],
    experience: "Built firmware for the MIT Solar Electric Vehicle Team; PCB design.",
    availability: 8, avatar: { figure: "headwrap+glasses", color: "#1f3fbf" },
  }),
  person("Northeastern", {
    username: "ethan_b", name: "Ethan Brooks", role: "BUILDER", major: "Computer Science", graduationYear: 2027,
    skills: ["Mobile development", "React Native", "Frontend development", "Software engineering"], interests: ["Fintech", "Games"],
    experience: "Two co-ops building React Native apps; shipped a habit tracker with 2k users.",
    availability: 18, avatar: { figure: "curly", color: "#e8552e" },
  }),
  person("BU", {
    username: "maria_r", name: "Maria Rossi", role: "BUILDER", major: "Data Science", graduationYear: 2027,
    skills: ["Machine learning", "Natural language processing", "Python", "PyTorch"], interests: ["Health", "AI tools"],
    experience: "Research assistant on clinical NLP; Kaggle competitions; Python and PyTorch.",
    availability: 13, avatar: { figure: "long+glasses", color: "#d59bd6" },
  }),
  person("Harvard", {
    username: "sam_o", name: "Sam Okoro", role: "BUILDER", major: "Computer Science", graduationYear: 2028,
    skills: ["Frontend development", "Web accessibility", "Design systems", "Software engineering"], interests: ["Education", "Accessibility"],
    experience: "Built the accessibility audit tool for a Harvard student org; loves design systems.",
    availability: 8,
  }),
  person("Tufts", {
    username: "hana_k", name: "Hana Kim", role: "BUILDER", major: "Human Factors Engineering", graduationYear: 2026,
    skills: ["UX research", "User interviews", "Product design", "Frontend development"], interests: ["Health", "Accessibility", "Education"],
    experience: "UX intern at a health-tech company; ran 40+ usability sessions.",
    availability: 13, avatar: { figure: "bun", color: "#f2c94c" },
  }),
  person("MIT", {
    username: "arjun_m", name: "Arjun Mehta", role: "BUILDER", major: "Computer Science and AI", graduationYear: 2027,
    skills: ["Machine learning", "Natural language processing", "Backend development", "Python"], interests: ["AI tools", "Education"],
    experience: "Fine-tuned tutoring models in a CSAIL UROP; built a RAG search engine for course notes.",
    availability: 18, avatar: { figure: "side-part+glasses", color: "#9b4fa0" },
  }),
  person("Wellesley", {
    username: "zoe_w", name: "Zoe Williams", role: "BUILDER", major: "Computer Science", graduationYear: 2027,
    skills: ["iOS development", "SwiftUI", "Backend development", "Mobile development"], interests: ["Fintech", "Social impact"],
    experience: "iOS intern at a neobank; built a SwiftUI app for Wellesley's dining hall menus.",
    availability: 13, avatar: { figure: "ponytail+glasses", color: "#1f3fbf" },
  }),
  person("Northeastern", {
    username: "diego_a", name: "Diego Álvarez", role: "BUILDER", major: "Computer Engineering", graduationYear: 2026,
    skills: ["Embedded systems", "Hardware engineering", "Mobile development"], interests: ["Hardware", "Mobility", "Climate"],
    experience: "Co-op on e-bike battery firmware; Bluetooth companion apps.",
    availability: 13, avatar: { figure: "short", color: "#f2c94c" },
  }),
  person("BU", {
    username: "fatima_z", name: "Fatima Zahra", role: "BUILDER", major: "Computer Science", graduationYear: 2028,
    skills: ["Full-stack development", "Vue", "Node.js", "Payments integration"], interests: ["Food", "Creator economy", "Social impact"],
    experience: "Full-stack projects with Vue and Node; built a Stripe checkout for a campus bakery.",
    availability: 8,
  }),
  person("Harvard", {
    username: "ben_c", name: "Ben Carter", role: "BUILDER", major: "Statistics", graduationYear: 2027,
    skills: ["Data science", "Web scraping", "Data visualization", "Backend development"], interests: ["Civic tech", "Data tools"],
    experience: "Scraped and cleaned Massachusetts open-data sets for a policy lab; dashboards in D3.",
    availability: 8, avatar: { figure: "bald+glasses", color: "#afcfe6" },
  }),
  person("Tufts", {
    username: "isla_m", name: "Isla Morgan", role: "BUILDER", major: "Biomedical Engineering", graduationYear: 2027,
    skills: ["Data science", "Bioinformatics", "Python", "R"], interests: ["Biotech", "Health"],
    experience: "Wrote analysis pipelines for a tissue-engineering lab; Python and R.",
    availability: 8, avatar: { figure: "curly+glasses", color: "#d59bd6" },
  }),
  person("MIT", {
    username: "yusuf_d", name: "Yusuf Demir", role: "BUILDER", major: "Computer Science", graduationYear: 2026,
    skills: ["Backend development", "Kubernetes", "PostgreSQL", "Message queues"], interests: ["Fintech", "Data tools"],
    experience: "Infrastructure intern at a payments company; Kubernetes, Postgres, Kafka.",
    availability: 18, avatar: { figure: "short+glasses", color: "#e8552e" },
  }),

  // Both
  person("MIT", {
    username: "priya_i", name: "Priya Iyer", role: "BOTH", major: "Computer Science", graduationYear: 2027,
    skills: ["Machine learning", "Product design", "Python"], interests: ["Health", "AI tools"],
    experience: "Built a symptom-triage chatbot at HackMIT (won best health hack); ML intern.",
    availability: 13, pitch: "Voice notes to structured clinic intake forms for community health workers. Open to joining other health startups too.",
    avatar: { figure: "long", color: "#9b4fa0" },
    neededSkills: ["Natural language processing", "Mobile development", "UX research"],
    pitchDetails: {
      problem: "Community health workers spend hours retyping visit notes into clinic intake forms.",
      solution: "Record a voice note after each visit, and the app fills in the structured intake form.",
      traction: "Best health hack at HackMIT; a community health center offered test data.",
      teamSize: 2, rolesOpen: ["Mobile developer", "UX researcher"],
    },
  }),
  person("Northeastern", {
    username: "mateo_s", name: "Mateo Silva", role: "BOTH", major: "Computer Science and Design", graduationYear: 2026,
    skills: ["Frontend development", "Product design", "Growth"], interests: ["Creator economy", "Music", "Games"],
    experience: "Freelance web designer for local musicians; built a beat-sharing app.",
    availability: 18, pitch: "A collaboration space where student musicians split royalties automatically. Happy to build for others too.",
    avatar: { figure: "curly", color: "#afcfe6" },
    neededSkills: ["Backend development", "Payments integration"],
    pitchDetails: {
      problem: "Student musicians collaborate constantly but split royalties by handshake, and someone always loses out.",
      solution: "A shared workspace that records who did what on each track and pays everyone their share automatically.",
      traction: "The beat-sharing app has 400 student musicians; 25 asked for royalty splits.",
      teamSize: 1, rolesOpen: ["Backend developer"],
    },
  }),
  person("Harvard", {
    username: "elena_p", name: "Elena Popescu", role: "BOTH", major: "Applied Mathematics", graduationYear: 2027,
    skills: ["Data science", "Financial modeling", "Backend development"], interests: ["Fintech", "Climate"],
    experience: "Quant research intern; built a carbon-credit price model for a class project.",
    availability: 13, pitch: "Transparent carbon-offset ratings for small businesses. Also glad to join a fintech team as a builder.",
    avatar: { figure: "bun", color: "#1f3fbf" },
    neededSkills: ["Frontend development", "Data visualization", "Sales"],
    pitchDetails: {
      problem: "Small businesses want to offset emissions but can't tell good carbon credits from worthless ones.",
      solution: "Transparent ratings for carbon-offset projects, with the evidence behind each score.",
      traction: "A price model from a class project; three local cafés asked for ratings.",
      teamSize: 1, rolesOpen: ["Frontend developer", "Sales lead"],
    },
  }),
  person("Wellesley", {
    username: "ruth_m", name: "Ruth Mensah", role: "BOTH", major: "Neuroscience", graduationYear: 2028,
    skills: ["UX research", "Writing", "Frontend development"], interests: ["Mental health", "Education", "Accessibility"],
    experience: "Peer counselor; built a mood-journal prototype in a Wellesley HCI class.",
    availability: 8, pitch: "A peer-support check-in app for college students, built with campus counseling centers.",
    neededSkills: ["Mobile development", "Backend development"],
    pitchDetails: {
      problem: "Students wait weeks for counseling appointments and often have no one to talk to in between.",
      solution: "A peer check-in app where trained student volunteers follow up between counseling sessions.",
      traction: "HCI class prototype; the campus counseling center agreed to advise.",
      teamSize: 1, rolesOpen: ["Mobile developer"],
    },
  }),
];
