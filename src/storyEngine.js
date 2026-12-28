
/**
 * DAMMY VIBES CINEMA AI
 * STORY INTELLIGENCE ENGINE
 *
 * Prepares structured screenplay instructions
 * for connection to a real AI model.
 */

export const GENRES = [
  'African Cinema',
  'Nollywood Drama',
  'Hollywood Action',
  'Romance',
  'Comedy',
  'Thriller',
  'Horror',
  'Adventure',
  'Science Fiction',
  'Fantasy',
  'Crime',
  'Historical Drama'
]

export const FILM_LENGTHS = [
  'Short Film (5–15 minutes)',
  'Medium Film (20–45 minutes)',
  'Feature Film (90–120 minutes)',
  'Episode (5–10 minutes)'
]

export const STORY_TONES = [
  'Emotional',
  'Suspenseful',
  'Inspirational',
  'Realistic',
  'Dark and Serious',
  'Funny and Entertaining',
  'Epic and Cinematic'
]

export function validateStory(input) {
  const errors = []

  if (!input || typeof input !== 'object') {
    return {
      valid: false,
      errors: ['Please provide your film details.']
    }
  }

  if (!input.idea || input.idea.trim().length < 20) {
    errors.push(
      'Your story idea must contain at least 20 characters.'
    )
  }

  if (!GENRES.includes(input.genre)) {
    errors.push('Please select a valid film genre.')
  }

  if (!FILM_LENGTHS.includes(input.length)) {
    errors.push('Please select a valid film length.')
  }

  if (!STORY_TONES.includes(input.tone)) {
    errors.push('Please select a valid story tone.')
  }

  return {
    valid: errors.length === 0,
    errors
  }
}

export function buildScreenplayPrompt(input) {
  const validation = validateStory(input)

  if (!validation.valid) {
    throw new Error(validation.errors.join(' '))
  }

  return `
You are the professional screenplay intelligence
system of DAMMY VIBES CINEMA AI.

YOUR MISSION:
Transform the user's simple movie idea into a
complete, original, professionally structured
cinematic screenplay.

FILM DETAILS

Story idea:
${input.idea.trim()}

Genre:
${input.genre}

Film duration:
${input.length}

Story tone:
${input.tone}

SCREENPLAY REQUIREMENTS

1. Create an original and memorable movie title.

2. Write an engaging movie synopsis.

3. Establish the movie's world, setting and time period.

4. Create detailed main and supporting characters.
   Include their names, personalities, motivations,
   backgrounds and relationships.

5. Develop a strong beginning, middle and ending.

6. Divide the screenplay into properly numbered scenes.

7. Every scene must include:
   - Scene number
   - Location
   - Time of day
   - Visual description
   - Character actions
   - Character dialogue
   - Emotional atmosphere
   - Camera direction where useful

8. Make character personalities and appearances
   consistent throughout the movie.

9. Make dialogue natural, believable and appropriate
   to each character.

10. Give the movie a satisfying and memorable ending.

11. Avoid unnecessary repetition and filler scenes.

12. Write original material. Do not copy existing films.

FINAL OUTPUT STRUCTURE

A. MOVIE TITLE

B. GENRE AND FILM INFORMATION

C. MOVIE SYNOPSIS

D. MAIN CHARACTERS

E. SUPPORTING CHARACTERS

F. STORY STRUCTURE

G. COMPLETE SCREENPLAY

H. SCENE-BY-SCENE PRODUCTION BREAKDOWN

I. VISUAL STYLE AND CINEMATIC DIRECTION

J. MUSIC AND SOUND DIRECTION

IMPORTANT:
The screenplay must be detailed enough to serve as
the foundation for AI cinematic scene production.

Do not merely summarize the story.
Write the actual screenplay with scenes and dialogue.
`
}

export function createProductionPlan(screenplay) {
  if (!screenplay || typeof screenplay !== 'string') {
    throw new Error('A screenplay is required.')
  }

  return {
    projectType: 'CINEMATIC_FILM',
    screenplay,
    productionStages: [
      {
        id: 'characters',
        name: 'Character Design',
        status: 'pending'
      },
      {
        id: 'locations',
        name: 'Location Design',
        status: 'pending'
      },
      {
        id: 'storyboards',
        name: 'Scene Storyboards',
        status: 'pending'
      },
      {
        id: 'video',
        name: 'Cinematic Video Generation',
        status: 'pending'
      },
      {
        id: 'audio',
        name: 'Voice and Sound Production',
        status: 'pending'
      },
      {
        id: 'editing',
        name: 'Film Editing',
        status: 'pending'
      },
      {
        id: 'export',
        name: 'Final Film Export',
        status: 'pending'
      }
    ]
  }
}
