
export const CINEMA_AI = {
  name: "DAMMY VIBES CINEMA AI",
  version: "1.0.0",
  engine: "DV_CINEMA_BRAIN",
  tagline: "Your Imagination. Your Story. Your Cinema.",
};

export const GENRES = [
  "Action",
  "Drama",
  "Comedy",
  "Romance",
  "Thriller",
  "Horror",
  "Science Fiction",
  "Fantasy",
  "Adventure",
  "Crime",
  "Historical",
  "Documentary",
];

export const FILM_LENGTHS = [
  "5 minutes",
  "10 minutes",
  "15 minutes",
  "30 minutes",
  "60 minutes",
];

export const STORY_TONES = [
  "Realistic",
  "Emotional",
  "Cinematic",
  "Dark",
  "Inspirational",
  "Suspenseful",
  "Epic",
];

export function validateCinemaStory(input = {}) {
  const errors = [];

  if (
    typeof input.idea !== "string" ||
    input.idea.trim().length < 20
  ) {
    errors.push(
      "Please provide a story idea with at least 20 characters."
    );
  }

  if (!GENRES.includes(input.genre)) {
    errors.push("Please select a valid movie genre.");
  }

  if (!FILM_LENGTHS.includes(input.length)) {
    errors.push("Please select a valid film duration.");
  }

  if (!STORY_TONES.includes(input.tone)) {
    errors.push("Please select a valid story tone.");
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

export function buildCinemaBrainPrompt(input = {}) {
  const validation = validateCinemaStory(input);

  if (!validation.valid) {
    throw new Error(validation.errors.join(" "));
  }

  return `
You are the Cinema Brain of DAMMY VIBES CINEMA AI.

IDENTITY:
${CINEMA_AI.name}

MISSION:
Transform the user's simple idea into a professionally
structured, original, cinematic movie screenplay.

USER STORY IDEA:
${input.idea.trim()}

GENRE:
${input.genre}

FILM DURATION:
${input.length}

STORY TONE:
${input.tone}

PRODUCTION REQUIREMENTS:

1. Create an original movie title.
2. Write a compelling movie synopsis.
3. Develop detailed character profiles.
4. Define each character's appearance,
   personality, motivation and background.
5. Create a consistent world and locations.
6. Divide the movie into logical scenes.
7. Write complete screenplay action.
8. Include natural, believable dialogue.
9. Describe camera angles and camera movement.
10. Describe lighting, atmosphere and visual style.
11. Maintain character and costume continuity.
12. Create a scene-by-scene production breakdown.
13. Ensure the story has a strong beginning,
    engaging middle and satisfying ending.
14. Match the selected film duration.
15. Avoid unnecessary filler scenes.

OUTPUT FORMAT:

MOVIE TITLE

MOVIE SYNOPSIS

MAIN CHARACTERS

CHARACTER APPEARANCE GUIDE

LOCATIONS

COMPLETE SCREENPLAY

SCENE-BY-SCENE BREAKDOWN

DIALOGUE

CAMERA AND CINEMATOGRAPHY NOTES

LIGHTING AND VISUAL DIRECTION

SOUND AND MUSIC DIRECTION

PRODUCTION PLAN

FINAL DIRECTOR'S NOTES

IMPORTANT:
Create original storytelling.
Do not copy existing movies.
Preserve consistency across all scenes.
Write professionally, as a real film production team
would prepare a movie for production.
`;
}

export function createCinemaProductionPlan(screenplay) {
  if (
    typeof screenplay !== "string" ||
    screenplay.trim().length === 0
  ) {
    throw new Error("A screenplay is required.");
  }

  return [
    {
      id: "characters",
      title: "Character Creation",
      status: "pending",
    },
    {
      id: "locations",
      title: "Cinematic Location Design",
      status: "pending",
    },
    {
      id: "storyboards",
      title: "Scene Storyboards",
      status: "pending",
    },
    {
      id: "video",
      title: "Cinematic Video Generation",
      status: "pending",
    },
    {
      id: "audio",
      title: "Voice and Sound Production",
      status: "pending",
    },
    {
      id: "editing",
      title: "Film Editing and Assembly",
      status: "pending",
    },
    {
      id: "export",
      title: "Final Movie Export",
      status: "pending",
    },
  ];
}
