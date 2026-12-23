/* Muscles, colours, the exercise library and the starting list for each day. */
const COLOR = { chest: '#FFE500', tri: '#C79BFF', back: '#4C93FF', bi: '#FF8A5C', legs: '#35D07F', sh: '#FF9EC8', abs: '#9FE8F0', cardio: '#FF4A4A' };
const SHADE = { chest: '#C4AE00', tri: '#9470C9', back: '#3270CF', bi: '#CC6438', legs: '#259C5E', sh: '#CC7099', abs: '#6FB6BE', cardio: '#C23030' };
const MUSCLE = { chest: 'Chest', tri: 'Triceps', back: 'Back', bi: 'Biceps', legs: 'Legs', sh: 'Shoulders', abs: 'Abs' };

// name, short name for the side tab, muscle, kind, first-time weight, first-time reps
// kind: load = weight and reps, body = body weight plus anything added, time = seconds held
const LIBRARY = [
  ['Bench press', 'Bench', 'chest', 'load', 135, 8], ['Incline barbell', 'Incline', 'chest', 'load', 95, 8], ['Incline dumbbell', 'Incline DB', 'chest', 'load', 45, 10],
  ['Machine chest press', 'Machine', 'chest', 'load', 100, 10], ['Pec deck', 'Pec deck', 'chest', 'load', 100, 12], ['Cable fly', 'Cable fly', 'chest', 'load', 25, 12], ['Dips', 'Dips', 'chest', 'body', 0, 8],
  ['Cable pushdown', 'Pushdown', 'tri', 'load', 50, 12], ['Overhead extension', 'Overhead', 'tri', 'load', 40, 12], ['Skull crushers', 'Skulls', 'tri', 'load', 50, 10],
  ['Lat pulldown', 'Pulldown', 'back', 'load', 120, 10], ['T-bar row', 'T-bar', 'back', 'load', 70, 10], ['Wide cable row', 'Wide row', 'back', 'load', 100, 10], ['Narrow cable row', 'Narrow', 'back', 'load', 110, 10],
  ['Barbell row', 'BB row', 'back', 'load', 95, 10], ['Chest-supported row', 'Supported', 'back', 'load', 70, 10], ['Pull-ups', 'Pull-ups', 'back', 'body', 0, 6], ['Straight-arm pulldown', 'Straight', 'back', 'load', 40, 12],
  ['Bayesian cable curl', 'Bayesian', 'bi', 'load', 20, 12], ['Hammer curl', 'Hammer', 'bi', 'load', 30, 10], ['Incline curl', 'Incl. curl', 'bi', 'load', 25, 10], ['Preacher curl', 'Preacher', 'bi', 'load', 50, 10], ['Barbell curl', 'BB curl', 'bi', 'load', 60, 10],
  ['Overhead press', 'Press', 'sh', 'load', 75, 8], ['Lateral raise', 'Lateral', 'sh', 'load', 15, 12], ['Rear delt fly', 'Rear delt', 'sh', 'load', 70, 12], ['Face pull', 'Face pull', 'sh', 'load', 40, 12], ['Shrugs', 'Shrugs', 'sh', 'load', 60, 12],
  ['Cable crunch', 'Crunch', 'abs', 'load', 70, 12], ['Hanging leg raise', 'Leg raise', 'abs', 'body', 0, 10], ['Ab wheel', 'Ab wheel', 'abs', 'body', 0, 8], ['Plank', 'Plank', 'abs', 'time', 0, 45],
  ['Squat', 'Squat', 'legs', 'load', 155, 8], ['Hack squat', 'Hack', 'legs', 'load', 140, 10], ['Leg press', 'Leg press', 'legs', 'load', 230, 10], ['Leg extension', 'Extension', 'legs', 'load', 100, 12], ['Leg curl', 'Leg curl', 'legs', 'load', 80, 12],
  ['Abduction', 'Abduct', 'legs', 'load', 100, 15], ['Adduction', 'Adduct', 'legs', 'load', 100, 15], ['Calf raise', 'Calves', 'legs', 'load', 120, 12], ['Bulgarian split squat', 'Bulgarian', 'legs', 'load', 30, 10], ['Romanian deadlift', 'RDL', 'legs', 'load', 115, 10], ['Hip thrust', 'Hip thrust', 'legs', 'load', 135, 10]
].map(([n, t, m, kind, w, r]) => ({ n, t, m, kind, w, r }));

// name, how it reads when the block is tall, the two muscles that colour it
// every day there is: its name, the name on two lines, and the two muscles it's coloured and rested by.
// The first four are the split until someone picks their own under Edit days
const DAYS = [
  ['Chest and tri', 'Chest\nand tri', 'chest', 'tri'], ['Back and bi', 'Back\nand bi', 'back', 'bi'],
  ['Legs', 'Legs', 'legs', 'legs'], ['Shoulders and abs', 'Shoulders\nand abs', 'sh', 'abs'],
  ['Push', 'Push', 'chest', 'tri'], ['Pull', 'Pull', 'back', 'bi'],
  ['Cardio', 'Cardio', 'cardio', 'cardio']   // opens the cardio sheet, not a workout
];
// the four pages, in the order they sit side by side
const TAB = { lift: 0, check: 1, food: 2, trends: 3 };
const STARTERS = {
  'Chest and tri': ['Bench press', 'Incline barbell', 'Pec deck', 'Dips', 'Cable pushdown', 'Overhead extension'],
  'Back and bi': ['Lat pulldown', 'T-bar row', 'Wide cable row', 'Narrow cable row', 'Bayesian cable curl', 'Hammer curl'],
  'Legs': ['Squat', 'Hack squat', 'Leg extension', 'Leg curl', 'Abduction', 'Adduction'],
  'Shoulders and abs': ['Overhead press', 'Lateral raise', 'Rear delt fly', 'Cable crunch', 'Hanging leg raise', 'Plank'],
  'Push': ['Bench press', 'Incline barbell', 'Overhead press', 'Lateral raise', 'Cable pushdown', 'Overhead extension'],
  'Pull': ['Lat pulldown', 'T-bar row', 'Wide cable row', 'Rear delt fly', 'Bayesian cable curl', 'Hammer curl']
};
if (typeof module !== 'undefined') module.exports = { TAB, COLOR, SHADE, MUSCLE, LIBRARY, DAYS, STARTERS };
