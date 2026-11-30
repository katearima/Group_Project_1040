<script setup lang="ts">
/**
 * The read-only part of a profile card: school, location, hours, skills, interests and experience. Used on
 * your own profile page and when viewing someone else's, so both look the same.
 */
defineProps<{
  profile: {
    university: string;
    major: string;
    graduationYear: number;
    location: string;
    availability: number;
    skills: string[];
    interests: string[];
    experience: string;
  };
}>();
</script>

<template>
  <p class="muted">{{ profile.university }}<template v-if="profile.major"> · {{ profile.major }}</template> · Class of {{ profile.graduationYear }} · {{ profile.location }} · {{ profile.availability }} h/week</p>
  <div class="row wrap"><span v-for="skill in profile.skills" :key="`s-${skill}`" class="chip">{{ skill }}</span></div>
  <div class="row wrap"><span v-for="interest in profile.interests" :key="`i-${interest}`" class="chip interest">{{ interest }}</span></div>
  <p v-if="profile.experience">{{ profile.experience }}</p>
</template>

<style scoped>
.chip.interest {
  background: #f9e7c2;
}
</style>
