import type { PlanDay, PlanExercise, PlanMeal, RuleNote } from "./types";

const meal = (id: string, time: string, name: string, description: string, kcal: number, protein: number): PlanMeal => ({
  id, time, name, description, kcal, protein,
});
const ex = (id: string, name: string, sets: number, reps: string): PlanExercise => ({ id, name, sets, reps });

const MILK = (d: string) => meal(`${d}-milk`, "4:00 pm", "Office milk", "1 cup milk (250 ml), plain", 150, 8);
const PREGYM = (d: string) => meal(`${d}-pre`, "6:00 am", "Pre-gym", "1 banana and black coffee or water", 105, 1);

export const SEED_PLAN: PlanDay[] = [
  {
    weekday: 1, tag: "Upper", title: "Upper body", when: "Gym, 6:30 am, 1 hr", kind: "gym",
    hint: "Chicken dinner tonight. Skip the canteen sweet.",
    meals: [
      PREGYM("mon"),
      meal("mon-bf", "8:00 am", "Breakfast", "2 whole eggs as bhurji, 2 slices brown bread, 1 banana, 1 spoon seeds", 465, 21),
      meal("mon-lunch", "1:00 pm", "Lunch", "Canteen: 2 eggs, dal, 2 roti, 1 cup rice, sabzi (skip the sweet on most days)", 820, 33),
      MILK("mon"),
      meal("mon-dinner", "7:30 pm", "Dinner", "Chicken curry (250 g chicken with bone), 4 roti, sabzi, 1 bowl dahi", 1110, 62),
    ],
    exercises: [
      ex("mon-1", "Machine chest press", 3, "8-12"),
      ex("mon-2", "Lat pulldown", 3, "10"),
      ex("mon-3", "Seated cable row", 3, "10"),
      ex("mon-4", "Dumbbell shoulder press", 3, "10"),
      ex("mon-5", "Triceps pushdown", 2, "12"),
    ],
  },
  {
    weekday: 2, tag: "Lower", title: "Lower body", when: "Gym, 6:30 am, 1 hr", kind: "gym",
    hint: "Big egg breakfast and fish dinner make up for the egg-free lunch.",
    meals: [
      PREGYM("tue"),
      meal("tue-bf", "8:00 am", "Breakfast", "3 whole eggs and 2 whites as omelette, 2 slices brown bread, 1 banana, 1 spoon seeds", 569, 34),
      meal("tue-lunch", "1:00 pm", "Lunch", "Canteen: dal (take a second bowl), 2 roti, 1 cup rice, sabzi. No eggs today", 760, 24),
      MILK("tue"),
      meal("tue-dinner", "7:30 pm", "Dinner", "Fish curry (200 g fish), 2 roti, ½ cup rice, sabzi, 1 bowl dahi", 880, 49),
    ],
    exercises: [
      ex("tue-1", "Leg press or goblet squat", 4, "8-10"),
      ex("tue-2", "Romanian deadlift", 3, "10"),
      ex("tue-3", "Walking lunges", 3, "10 each leg"),
      ex("tue-4", "Leg curl", 3, "12"),
      ex("tue-5", "Plank", 3, "40 sec"),
    ],
  },
  {
    weekday: 3, tag: "Swim", title: "Swim day", when: "Easy laps, 30 to 40 min", kind: "swim",
    hint: "Biryani at lunch is fine. Keep the rice moderate and add salad.",
    meals: [
      meal("wed-pre", "6:00 am", "Before you start", "1 banana before swimming", 105, 1),
      meal("wed-bf", "8:00 am", "Breakfast", "2 whole eggs as bhurji, 2 slices brown bread, 1 banana, 1 spoon seeds", 465, 21),
      meal("wed-lunch", "1:00 pm", "Lunch", "Canteen: chicken biryani and egg, cucumber and onion salad (keep rice moderate)", 800, 36),
      MILK("wed"),
      meal("wed-dinner", "7:30 pm", "Dinner", "Fish curry (200 g fish), 2 roti, big salad, sabzi, 1 bowl dahi", 820, 48),
    ],
    exercises: [
      ex("wed-1", "Easy laps", 1, "30 to 40 min"),
      ex("wed-2", "Stretch shoulders and hips", 1, "5 min"),
    ],
  },
  {
    weekday: 4, tag: "Push-pull", title: "Push, pull and arms", when: "Gym, 6:30 am, 1 hr", kind: "gym",
    hint: "Same shape as Tuesday: egg-heavy breakfast, fish dinner.",
    meals: [
      PREGYM("thu"),
      meal("thu-bf", "8:00 am", "Breakfast", "3 whole eggs and 2 whites as omelette, 2 slices brown bread, 1 banana, 1 spoon seeds", 569, 34),
      meal("thu-lunch", "1:00 pm", "Lunch", "Canteen: dal, 2 roti, 1 cup rice, sabzi, 2 small paneer pieces. No eggs today", 800, 30),
      MILK("thu"),
      meal("thu-dinner", "7:30 pm", "Dinner", "Fish curry (200 g fish), 2 roti, ½ cup rice, sabzi, 1 bowl dahi", 880, 49),
    ],
    exercises: [
      ex("thu-1", "Incline press (dumbbell or machine)", 3, "10"),
      ex("thu-2", "Assisted pull-ups or lat pulldown", 3, "8"),
      ex("thu-3", "Cable lateral raise", 3, "12"),
      ex("thu-4", "Dumbbell curl", 3, "12"),
      ex("thu-5", "Cable triceps extension", 3, "12"),
    ],
  },
  {
    weekday: 5, tag: "Legs", title: "Legs, glutes and core", when: "Gym, 6:30 am, 1 hr", kind: "gym",
    hint: "Chicken dinner again. Add leafy greens to your sabzi tonight.",
    meals: [
      PREGYM("fri"),
      meal("fri-bf", "8:00 am", "Breakfast", "3 whole eggs as bhurji, 2 slices brown bread, 1 banana, 1 spoon seeds", 535, 27),
      meal("fri-lunch", "1:00 pm", "Lunch", "Canteen: dal, 2 roti, 1 cup rice, sabzi, 2 small chicken pieces (skip the sweet on most days)", 840, 36),
      MILK("fri"),
      meal("fri-dinner", "7:30 pm", "Dinner", "Chicken curry (250 g chicken with bone), 4 roti, sabzi, 1 bowl dahi", 1110, 62),
    ],
    exercises: [
      ex("fri-1", "Leg press or squat", 3, "10"),
      ex("fri-2", "Hip thrust", 3, "10"),
      ex("fri-3", "Step-ups", 3, "10 each leg"),
      ex("fri-4", "Standing calf raise", 3, "15"),
      ex("fri-5", "Hanging or lying leg raise", 3, "12"),
    ],
  },
  {
    weekday: 6, tag: "Rest", title: "Rest day", when: "Optional 30 min walk", kind: "rest",
    hint: "Biryani for lunch is part of the plan. Fish for dinner.",
    meals: [
      meal("sat-bf", "8:30 am", "Breakfast", "3 whole eggs, 1 roti, 150 g dahi, 1 banana, 1 spoon seeds", 565, 29),
      meal("sat-lunch", "1:30 pm", "Lunch", "Chicken biryani in a moderate portion, with raita or salad", 750, 34),
      meal("sat-dinner", "7:30 pm", "Dinner", "Fish curry (200 g fish), 1 cup rice, 1 roti, sabzi, 1 bowl dahi", 880, 48),
    ],
    exercises: [
      ex("sat-1", "Easy walk (optional)", 1, "30 min"),
      ex("sat-2", "Stretching or mobility (optional)", 1, "10 min"),
    ],
  },
  {
    weekday: 7, tag: "Football", title: "Football or run", when: "6:30 am, 1.5 hr football, or 30 to 40 min easy run", kind: "football",
    hint: "Eat a real breakfast after playing. Keep noodles as an occasional treat.",
    meals: [
      meal("sun-pre", "6:00 am", "Before you start", "1 banana and water", 105, 1),
      meal("sun-bf", "8:30 am", "Breakfast", "3 whole eggs as bhurji, 2 slices brown bread, 1 banana, 150 g dahi", 565, 30),
      meal("sun-lunch", "1:30 pm", "Lunch", "Dal, 1 cup rice, 1 roti, sabzi, and fish curry (200 g fish) or chicken curry", 930, 52),
      meal("sun-dinner", "7:30 pm", "Dinner", "Chicken curry (200 g chicken with bone), 3 roti, sabzi, 1 bowl dahi (replaces the usual chicken noodles)", 960, 51),
    ],
    exercises: [
      ex("sun-1", "Football or easy run", 1, "90 min / 30 to 40 min"),
      ex("sun-2", "Stretch", 1, "5 to 10 min"),
    ],
  },
];

export const SEED_RULES: RuleNote[] = [
  { id: "targets", title: "Daily targets", body: "Kcal 2,200 to 2,400. Protein 110 to 130 g. Water 3 to 3.5 L (12 to 14 glasses). Sleep 7 hours or more. Dinner at 7:30 pm every day, bed around 10 pm. Kcal and protein are rough estimates." },
  { id: "eggs", title: "Eggs", body: "2 to 4 whole eggs a day is fine for most healthy people. Add egg whites for extra protein. Anyone with high cholesterol should get a lipid profile first." },
  { id: "fish", title: "Fish dinners", body: "Tuesday, Wednesday, Thursday, Saturday." },
  { id: "veg", title: "Vegetables", body: "Keep the usual lauki, bhindi, brinjal, cabbage, beans. Add leafy greens 3 to 4 times a week, a salad with dinner, sweet potato before gym days. Half the dinner plate should be vegetables." },
  { id: "weekly", title: "Weekly check", body: "Weigh in once a week on the same morning before eating. Target +0.25 to +0.5 kg a month. No gain after 3 weeks, add about 200 kcal. Gaining more than 0.7 kg a month, trim a roti or the milk. Waist and mirror photo every 2 weeks." },
  { id: "supps", title: "Supplements", body: "Whey is optional (only to fill a protein gap). Creatine monohydrate 3 to 5 g a day is well studied. Check with a doctor before adding supplements." },
];

/** Meals whose text changed after first release. Applied once to plans that still hold the old wording (see ensureSeeded). */
export const SEED_MEAL_UPDATES: { id: string; from: string[]; to: PlanMeal }[] = [
  { id: "mon-dinner", from: ["200 to 250 g chicken, 4 roti, sabzi, 1 bowl dahi", "Chicken curry (250 g chicken with bone), 4 roti, sabzi, 1 bowl dahi"], to: meal("mon-dinner", "7:30 pm", "Dinner", "Chicken curry (250 g chicken with bone), 4 roti, sabzi, 1 bowl dahi", 1110, 62) },
  { id: "tue-dinner", from: ["200 g fish, 2 roti, ½ cup rice, sabzi, 1 bowl dahi", "Fish curry (200 g fish), 2 roti, ½ cup rice, sabzi, 1 bowl dahi"], to: meal("tue-dinner", "7:30 pm", "Dinner", "Fish curry (200 g fish), 2 roti, ½ cup rice, sabzi, 1 bowl dahi", 880, 49) },
  { id: "wed-dinner", from: ["200 g fish, 2 roti, big salad, sabzi, 1 bowl dahi", "Fish curry (200 g fish), 2 roti, big salad, sabzi, 1 bowl dahi"], to: meal("wed-dinner", "7:30 pm", "Dinner", "Fish curry (200 g fish), 2 roti, big salad, sabzi, 1 bowl dahi", 820, 48) },
  { id: "thu-dinner", from: ["200 g fish, 2 roti, ½ cup rice, sabzi, 1 bowl dahi", "Fish curry (200 g fish), 2 roti, ½ cup rice, sabzi, 1 bowl dahi"], to: meal("thu-dinner", "7:30 pm", "Dinner", "Fish curry (200 g fish), 2 roti, ½ cup rice, sabzi, 1 bowl dahi", 880, 49) },
  { id: "fri-dinner", from: ["200 to 250 g chicken, 4 roti, sabzi, 1 bowl dahi", "Chicken curry (250 g chicken with bone), 4 roti, sabzi, 1 bowl dahi"], to: meal("fri-dinner", "7:30 pm", "Dinner", "Chicken curry (250 g chicken with bone), 4 roti, sabzi, 1 bowl dahi", 1110, 62) },
  { id: "sat-dinner", from: ["200 g fish, 1 cup rice, 1 roti, sabzi, 1 bowl dahi", "Fish curry (200 g fish), 1 cup rice, 1 roti, sabzi, 1 bowl dahi"], to: meal("sat-dinner", "7:30 pm", "Dinner", "Fish curry (200 g fish), 1 cup rice, 1 roti, sabzi, 1 bowl dahi", 880, 48) },
  { id: "sun-lunch", from: ["Dal, rice, 1 roti, sabzi, and fish or chicken", "Dal, 1 cup rice, 1 roti, sabzi, and fish curry (200 g fish) or chicken curry"], to: meal("sun-lunch", "1:30 pm", "Lunch", "Dal, 1 cup rice, 1 roti, sabzi, and fish curry (200 g fish) or chicken curry", 930, 52) },
  { id: "sun-dinner", from: ["200 g chicken, 3 roti, sabzi, 1 bowl dahi (replaces the usual chicken noodles)", "Chicken curry (200 g chicken with bone), 3 roti, sabzi, 1 bowl dahi (replaces the usual chicken noodles)"], to: meal("sun-dinner", "7:30 pm", "Dinner", "Chicken curry (200 g chicken with bone), 3 roti, sabzi, 1 bowl dahi (replaces the usual chicken noodles)", 960, 51) },
];
