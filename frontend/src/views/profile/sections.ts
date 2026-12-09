import { Eye, EyeOff, Hammer, Heart, Images, LayoutGrid, Lightbulb, MessageSquareText, Repeat, SlidersHorizontal, UserRound, CircleUserRound } from "lucide-vue-next";
import type { ProfileData } from "../../components/ProfileForm.vue";
import { ROLE_LABEL } from "../../state/profiles.ts";
import type { MissingItem } from "../../state/publishing.ts";
import { hoursRange } from "../../../../src/concepts/skills.ts";

/** Your own profile as `/profiles/mine` returns it. */
export type Mine = ProfileData & { profile: string; startupPitch: string | null; neededSkills: string[]; visible: boolean };

export type SectionId =
  | "overview"
  | "visibility"
  | "basics"
  | "skills"
  | "interests"
  | "picture"
  | "about"
  | "gallery"
  | "pitch"
  | "preferences"
  | "role"
  | "preview";

export interface Section {
  id: SectionId;
  label: string;
  /** One line under the heading on the subpage. */
  description: string;
  /** What is there now, for the Overview list. */
  summary: string;
  icon: typeof Eye;
  /** Something on this subpage is needed before the profile can be published. */
  missing: boolean;
}

function listed(items: string[], none: string): string {
  return items.length ? items.join(", ") : none;
}

/** The Profile tab's subpages, in menu order, for this profile. */
export function profileSections(mine: Mine, missing: MissingItem[]): Section[] {
  const isFounder = mine.role === "FOUNDER" || mine.role === "BOTH";
  const needs = new Set(missing.map((item) => item.page));
  const sections: (Omit<Section, "missing"> | false)[] = [
    {
      id: "overview",
      label: "Overview",
      description: "Where your profile stands, and what's in each part.",
      summary: "",
      icon: LayoutGrid,
    },
    {
      id: "visibility",
      label: "Visibility",
      description: "Who can see your profile. Publish it to appear in Discover, or hide it any time.",
      summary: mine.visible ? "Visible in Discover" : missing.length ? "Draft, not visible yet" : "Hidden from Discover",
      icon: mine.visible ? Eye : EyeOff,
    },
    {
      id: "basics",
      label: "Basics",
      description: "Who you are and where you work from. Others see your location's name, never its exact coordinates.",
      summary: [mine.name, `${mine.university} ${mine.graduationYear}`, mine.location, `${hoursRange(mine.availability).label} hrs/week`]
        .filter((part) => part.trim())
        .join(" · "),
      icon: UserRound,
    },
    {
      id: "skills",
      label: "Skills & experience",
      description: "What you can do and what you've built. Skills count most in matching.",
      summary: listed(mine.skills, "No skills yet. Add at least one to publish."),
      icon: Hammer,
    },
    {
      id: "interests",
      label: "Interests",
      description: "Industries or problems you care about.",
      summary: listed(mine.interests, "No interests yet. Add at least one to publish."),
      icon: Heart,
    },
    {
      id: "picture",
      label: "Profile picture",
      description: "Upload a photo, or pick a drawn figure. You can switch any time.",
      summary: "A photo or a drawn figure",
      icon: CircleUserRound,
    },
    {
      id: "about",
      label: "About you",
      description: "Optional extras shown on your profile. They don't change who you're matched with.",
      summary: "Pronouns, languages, links, prompts and what you're looking for",
      icon: MessageSquareText,
    },
    {
      id: "gallery",
      label: "Gallery",
      description: "Show what you've built, your team, or your prototype.",
      summary: "Up to 4 photos",
      icon: Images,
    },
    isFounder && {
      id: "pitch",
      label: "Startup pitch",
      description: "What are you building, and who do you need? It's the first thing builders read on your card.",
      summary: mine.startupPitch?.trim() || "No pitch yet. Add one to publish.",
      icon: Lightbulb,
    },
    {
      id: "preferences",
      label: "Matching preferences",
      description: "Who you'd like to see first in Discover.",
      summary: "Skills, interests, universities, distance and hours you're looking for",
      icon: SlidersHorizontal,
    },
    {
      id: "role",
      label: "Role",
      description: "Founder, builder, or both. You can change it any time.",
      summary: ROLE_LABEL[mine.role],
      icon: Repeat,
    },
    {
      id: "preview",
      label: "How others see you",
      description: "Your profile exactly as other people see it.",
      summary: "Preview your profile",
      icon: Eye,
    },
  ];
  return sections
    .filter((section): section is Omit<Section, "missing"> => section !== false)
    .map((section) => ({ ...section, missing: needs.has(section.id as MissingItem["page"]) }));
}
