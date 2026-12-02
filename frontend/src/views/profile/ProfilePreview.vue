<script setup lang="ts">
import { computed } from "vue";
import { useSession } from "../../state/session.ts";
import type { PublicProfile } from "../../state/profiles.ts";
import { shortName } from "../../../../src/concepts/names.ts";
import PersonProfile from "../../components/PersonProfile.vue";
import type { Mine } from "./sections.ts";

const props = defineProps<{ mine: Mine }>();
const { state } = useSession();

/** Your profile exactly as other people see it: the location name, never the coordinates. */
const preview = computed<PublicProfile>(() => {
  const profile = props.mine;
  return {
    role: profile.role,
    // Others only ever see your first name and last initial.
    name: shortName(profile.name),
    university: profile.university,
    major: profile.major,
    graduationYear: profile.graduationYear,
    skills: profile.skills,
    experience: profile.experience,
    interests: profile.interests,
    location: profile.location,
    availability: profile.availability,
    startupPitch: profile.startupPitch,
    neededSkills: profile.neededSkills,
  };
});
</script>

<template>
  <div class="preview-page">
    <div class="preview surface">
      <PersonProfile :user="state.username ?? ''" :profile="preview" :score="undefined" :live="false" flow />
    </div>
    <p class="preview-note muted">Others also see how well you fit what they're looking for.</p>
  </div>
</template>

<style scoped>
.preview {
  /* `clip` rounds the corners without making the card a scroll box, so the header can still pin. */
  overflow: clip;
}
.preview-note {
  margin: var(--space-3) 0 0;
  font-size: var(--text-xs);
}
</style>
