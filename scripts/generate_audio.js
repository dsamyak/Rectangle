import fetch from 'node-fetch';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const VOICE_ID = 'Xb7hH8MSUJpSbSDYk0k2';
const MODEL = 'eleven_multilingual_v2';
const OUTPUT_DIR = 'public/assets/audio';
const MAP_FILE = 'src/utils/audioMap.js';

const VOICE_SETTINGS = {
  statement:    { stability: 0.75, similarity_boost: 0.85, style: 0.2 },
  question:     { stability: 0.55, similarity_boost: 0.80, style: 0.5 },
  encouragement:{ stability: 0.50, similarity_boost: 0.90, style: 0.8 },
  emphasis:     { stability: 0.85, similarity_boost: 0.90, style: 0.1 },
  thinking:     { stability: 0.65, similarity_boost: 0.80, style: 0.4 },
  celebration:  { stability: 0.40, similarity_boost: 0.95, style: 0.9 },
  instruction:  { stability: 0.75, similarity_boost: 0.85, style: 0.2 },
};

const phrases = [
  // WONDER
  { text: "Do you see something hiding all around you?", style: 'question' },
  { text: "Look at your door. Look at your book. Look at your window. What shape do you notice?", style: 'question' },
  { text: "There is a secret shape everywhere. Can you find it?", style: 'thinking' },
  { text: "Let us discover what this mystery shape is!", style: 'statement' },
  
  // WONDER QUESTIONS (optional but good to have if user clicks)
  { text: "Look at a door. How many sides does it have?", style: 'question' },
  { text: "Think of a book. What shape is it?", style: 'question' },
  { text: "A picture frame has a special shape. What is it?", style: 'question' },
  { text: "Look at a phone screen. How many corners can you count?", style: 'question' },
  { text: "Windows on a building — what shape are they?", style: 'question' },

  // STORY
  { text: "Sarah and Mike were decorating their classroom for Art Day. There were picture frames, posters, and colourful charts everywhere!", style: 'statement' },
  { text: "Mike picked up a picture frame. \"How many sides does this have?\" asked their helper Robo. Mike traced his finger along the edges: one, two, three, four!", style: 'statement' },
  { text: "\"And how many corners?\" asked Robo. Sarah pointed at each corner of the frame. One, two, three, four! Four corners too!", style: 'question' },
  { text: "Robo pointed at the door. \"The door is the same shape! Four sides, four corners!\" Sarah looked around — the whiteboard, the window, even her notebook were the same shape!", style: 'statement' },
  { text: "\"Here is the secret,\" said Robo. \"The sides across from each other are always the same length. The top matches the bottom, and the left matches the right!\"", style: 'statement' },
  { text: "\"Now you know what a rectangle is!\" cheered Robo. \"Four sides, four corners, and opposite sides are always equal. Let us practice finding and making rectangles!\"", style: 'celebration' },

  // STORY HIGHLIGHTS
  { text: "4 sides!", style: 'emphasis' },
  { text: "4 corners!", style: 'emphasis' },
  { text: "Opposite sides are equal!", style: 'emphasis' },
  { text: "4 sides • 4 corners • Opposite sides equal", style: 'emphasis' },

  // SIMULATE
  { text: "Use the blueprint grid to design Sarah and Mike's Art Day frames and posters!", style: 'instruction' },
  { text: "Remember — a rectangle has 4 right-angle corners of 90 degrees and equal opposite sides.", style: 'thinking' },
  { text: "Check the live perimeter and area readouts as you place your four corner pins!", style: 'encouragement' },

  { text: "Can you spot all the real-world rectangles in Sarah and Mike's Art Day classroom?", style: 'question' },
  { text: "Tap on each rectangular object in the scene, and watch out for circles or triangles!", style: 'instruction' },
  { text: "Great eye! Real-world rectangles always have four 90-degree corners and equal opposite sides!", style: 'encouragement' },

  { text: "Welcome to the Framing Lab! Help Mike and Sarah verify their Art Day measurements.", style: 'question' },
  { text: "Solve for missing sides, square the wobbly window to 90 degrees, and check the banner area!", style: 'instruction' },
  { text: "You really know your rectangle geometry!", style: 'encouragement' },

  // PLAY / PRACTICE
  { text: "Amazing! That is correct!", style: 'encouragement' },
  { text: "Hmm, let us look at that again!", style: 'thinking' },
  { text: "Level complete! You are doing so well!", style: 'celebration' },
  { text: "What a streak! You are on fire!", style: 'celebration' },

  // PRACTICE QUESTIONS (all 32 possible questions from questionBank.js)
  { text: "How many sides does a rectangle have?", style: 'question' },
  { text: "How many sides does a square have?", style: 'question' },
  { text: "How many sides does a rhombus have?", style: 'question' },
  { text: "How many corners does a rectangle have?", style: 'question' },
  { text: "\"A rectangle has 4 sides.\" — True or False?", style: 'question' },
  { text: "\"A rectangle has 3 corners.\" — True or False?", style: 'question' },
  { text: "\"Opposite sides of a rectangle are the same length.\" — True or False?", style: 'question' },
  { text: "\"A rectangle has 5 sides.\" — True or False?", style: 'question' },
  { text: "\"A circle is a rectangle.\" — True or False?", style: 'question' },
  { text: "\"A door is shaped like a rectangle.\" — True or False?", style: 'question' },
  { text: "\"A rectangle must always be wider than tall.\" — True or False?", style: 'question' },
  { text: "\"A triangle has the same number of sides as a rectangle.\" — True or False?", style: 'question' },
  { text: "\"A notebook is shaped like a rectangle.\" — True or False?", style: 'question' },
  { text: "\"All sides of a rectangle are the same length.\" — True or False?", style: 'question' },
  { text: "Which of these is shaped like a rectangle?", style: 'question' },
  { text: "A rectangle has ___ sides.", style: 'question' },
  { text: "A rectangle has ___ corners.", style: 'question' },
  { text: "Which shape is NOT a rectangle?", style: 'question' },
  { text: "Which of these shapes is a rectangle?", style: 'question' },
  { text: "What is the difference between a rectangle and a square?", style: 'question' },
  { text: "A square is a special kind of rectangle. True or False?", style: 'question' },
  { text: "How are a rectangle and a square alike?", style: 'question' },
  { text: "Is a door shaped like a rectangle?", style: 'question' },
  { text: "Is a window shaped like a rectangle?", style: 'question' },
  { text: "Is a book shaped like a rectangle?", style: 'question' },
  { text: "Is a notebook shaped like a rectangle?", style: 'question' },
  { text: "Is a picture frame shaped like a rectangle?", style: 'question' },
  { text: "Is a phone screen shaped like a rectangle?", style: 'question' },
  { text: "Is a whiteboard shaped like a rectangle?", style: 'question' },
  { text: "Is a TV screen shaped like a rectangle?", style: 'question' },
  { text: "Is a laptop shaped like a rectangle?", style: 'question' },
  { text: "Is a tablet shaped like a rectangle?", style: 'question' },

  // REFLECT
  { text: "You found so many rectangles today!", style: 'question' },
  { text: "Can you teach Robo about rectangles? Answer these questions!", style: 'question' },
  { text: "You are a Shape Hero today! Amazing work!", style: 'celebration' },
];

// Main generation loop
async function generate() {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  const audioMap = {};

  for (const [i, { text, style }] of phrases.entries()) {
    const slug = text.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 40);
    const filename = `audio_${slug}_${i}.mp3`;
    const filepath = path.join(OUTPUT_DIR, filename);

    if (fs.existsSync(filepath)) {
      console.log(`[SKIP] ${filename}`);
      audioMap[text] = `/assets/audio/${filename}`;
      continue;
    }

    const res = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}`,
      {
        method: 'POST',
        headers: {
          'xi-api-key': process.env.VITE_ELEVENLABS_API_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text,
          model_id: MODEL,
          voice_settings: VOICE_SETTINGS[style] || VOICE_SETTINGS.statement,
        }),
      }
    );

    if (!res.ok) {
      console.error(`[ERROR] ${text}: ${res.status}`);
      continue;
    }

    const buffer = Buffer.from(await res.arrayBuffer());
    fs.writeFileSync(filepath, buffer);
    audioMap[text] = `/assets/audio/${filename}`;
    console.log(`[OK] ${filename}`);
  }

  // Write audioMap.js
  const mapContent = `// AUTO-GENERATED — do not edit manually
// Run: node scripts/generate_audio.js
export const audioMap = ${JSON.stringify(audioMap, null, 2)};
`;
  fs.writeFileSync(MAP_FILE, mapContent);
  console.log(`\naudioMap.js written with ${Object.keys(audioMap).length} entries.`);
}

generate().catch(console.error);
