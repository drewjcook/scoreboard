# Scoreboard

A private strength, sleep and food log for one person. It runs on Cloudflare's free plan as a full-screen app on an iPhone Home Screen.

There is nothing personal in this repository. What you log lives in your own Cloudflare account, behind a 6-digit passcode you pick the first time you open the app. Your Claude key is entered in the app, kept on the server, and never sent back to the phone.

## How it fits together

| Folder | What it is |
| --- | --- |
| `public/` | The app: plain HTML, CSS and JavaScript with no build step |
| `public/food/` | 418,290 US packaged foods by barcode, from USDA FoodData Central (October 2026, public domain) |
| `public/scan/` | The barcode reader, [zxing-wasm](https://github.com/Sec-ant/zxing-wasm) 3.1.8 (MIT) |
| `public/widget.js` | The Lock Screen widgets. The app doesn't run this one: people paste it into Scriptable |
| `src/index.js` | The server: passcode, saving, the sleep link, the widget link |
| `src/claude.js` | Every question asked of Claude, and the model prices |
| `src/sleep.js` | Reads sleep sent from Apple Health by an iPhone Shortcut |
| `src/food.js` | Looks up a barcode that isn't in the list on [Open Food Facts](https://world.openfoodfacts.org) (data under the Open Database License). Only the barcode is sent |

Cloudflare deploys this again every time the `main` branch changes.

## Changing it

1. After editing anything in `public/`, run `node tools/version.js` so phones notice there's a new version.
2. `npm install`, then `npm run dev` runs it on your computer.
3. `node test/sleep.test.js` checks the sleep reader, and `node test/food.test.js` checks the barcode lookup.
4. `bash test/app/run.sh` checks the whole app in a real browser against a real local server. The top of that file says what it needs. Name some to run only those, like `bash test/app/run.sh cardio`.
5. Every pull request runs all of them on GitHub too (`.github/workflows/tests.yml`).

## Saying it

The microphone at the top of Lift opens a box for saying (or typing) what you did and ate, all at once: "Bench 155 for 6, 5 and 5, pickleball for 30 minutes, then chicken and rice." The iPhone keyboard's own microphone does the listening, so no sound comes to Scoreboard or Claude, only the words. Claude turns them into lines and nothing is logged until you tap the button, which says exactly what it will save.

Anything you didn't say, like the reps, is a gray box to fill in, and a line with one isn't logged. Only food is estimated, and a food you've had before keeps its own numbers. Tap a line to fix or remove it, or Say more to add to it. It goes on the day that's open, or the day you name ("yesterday I ran"). Lifts join that day's finished workout if there is one. Undo is there for 15 seconds after, and everything can still be changed the usual way. An activity of your own, like pickleball, then shows up beside the others under Cardio.

It needs a Claude key, like food estimates, and counts toward the same daily limits. What goes to Claude is what you said, the names of the exercises, activities, days and last 100 foods in your log, and today's date. The code is in `public/say.js`.

## Sleep

Anyone can log sleep by hand on Check-in: tap the bar for the same times as last night, drag it, or type them. Settings, Automatic sleep connects an iPhone Shortcut that sends sleep from Apple Health, which covers an Apple Watch and anything else that saves sleep there. Stages only appear on nights that have them. Tapping the hours slept opens every night (`public/nights.js`). On a night with stages, a finger on the rows slides through it: the time, what was happening, and when that started and ended. Short stretches, like most times awake, catch the finger. A swipe on the big number changes the night.

## Forgotten days

Tap a day on the calendar, at the bottom of Check-in, to see what it held or fill in what's missing. Days are coloured by what was trained, and the calendar goes back to the first thing logged. Under Rested, one block opens that day's workout and the other its food. Nothing marks a day that was missed.

When the app starts, the days slide up into place (`comeIn()` in `public/days.js`). They can be tapped on the way. Nothing slides if a lift is going, with Reduce Motion on, or when you only switched away and came back.

Swiping back on the first page does the same for a workout or cardio. A workout logged late counts for its own date everywhere, including days rested and Trends. It opens like a finished workout, with no rest timer. A past day lists every exercise. On a small phone the name and the lines shrink first, then the last line says how many more there are.

## Trends

Every graph has its own length, from a week or eight weeks up to a year, and this phone remembers each one. "All time" shows up once a log is more than a year old. Tap the length to change it, or roll it on the lift. Swipe sideways anywhere on the lift for the next one. Rest a finger on its line to read it, or tap a point. Tap the lift's name for a list of all of them. The big number is your best set in that time. The line follows an estimate that puts weight, reps and reps left together, so 165 for 8 and 170 for 6 can be compared, and only the spreadsheet says that estimate as a number. The nights of sleep go from two weeks to six months, where each bar is a week's average. Calories you burn has no length, because it's only right for the last three or four weeks. The code is in `public/trends.js`.

Sets a week counts working sets for each muscle, not warm-ups, and averages them over the length you pick. A newer log is only divided by its own weeks.

Tap a muscle there to see which exercises those sets were, and when. Its bar grows into a page in its colour. Every exercise has its own line through time, and a block is one set, stacked on the day it was done. Slide a finger along the lines to read a day: how many sets, and the best one on each exercise. A tap keeps that day until the next tap. Past eight weeks, a column is a week, because single days get too thin to see. It works on a friend's Trends too, from the same lifts the graphs there are drawn from. The code is in `public/muscle.js`.

"Good days follow" compares each workout with that lift's own trend over the six weeks either side, so a long diet or a plateau doesn't count as bad days. It needs 20 workouts that have sleep from the night before or food from the day before, and lifts done on at least 4 days. Until then it says how many of the 20 there are.

## Food

Food has its own tab: protein so far, the rest of the day's numbers, and everything you've eaten before. What you've had today is on top, then what you usually have around this time, then the rest by when you last had it. The list is put in order when the page opens, so nothing moves under a finger. The time is kept when a food is logged on the day itself, since December 2026. Days before that only have an order, first to last, which counts for less. The code is in `public/food.js`.

The bars beside the big number are the last days of it, up to ten, as many as fit. Slide sideways anywhere on the white block to change the day, or hold at the edge of the screen to keep going. Everything on the page follows, so a forgotten day can be filled in there.

A tap on the bars opens the week. Slide there the same way, or tap either side of the open day for the next one. Each day is a stack of what was eaten, as tall as its calories, and the day you're on is wide enough to read. Tap a food in it to see its numbers or change how much you had. In order has the first thing logged at the bottom. By macro groups them by colour, biggest lowest, and the phone remembers which was used last. Yellow is a food with at least a quarter of its calories from protein; otherwise it's blue or orange, for whichever of carbs and fat has more calories, and gray when that isn't known. Closing it leaves Food on that day. The code is in `public/week.js`.

Tapping the day's numbers, or Settings, Your macros, is where anyone picks what Food shows: calories, protein, carbs, net carbs (carbs without the fiber), fat, unsaturated fat, saturated fat, fiber, sugar and sodium, as few or as many as they like, and which one is the big number. The big one is also on Lift. Until someone picks, it's protein over calories, carbs and the two fats. The code is in `public/macros.js`.

Each one can have a target. A gray number is one the app worked out, a black one is yours, and clearing it goes back to the app's. Food shows "of 300 g carbs" and a thin bar for every one, set or not. The app's own calories and protein come from the questions and body weight, or are 2,000 and 160 g until it knows those. From the calories come fat (30%, with 30% of that saturated), fiber (14 g for every 1,000) and sugar (90 g for every 2,000, counting what's in fruit and milk), and carbs are what's left. Sodium is 2,300 mg. Fat is both kinds together. With protein, carbs and fat set and calories left alone, calories come from those three. Calories can't be set below 1,500, nothing is said about going past a number, and friends don't see any of it.

Fiber, sugar and sodium started being kept in December 2026. A food without one shows "--", never 0, and a line under the box fills in what's missing with one question to Claude when it's tapped. The barcode list in the app doesn't have them, so for someone who follows one, a scan also asks Open Food Facts.

Typing narrows the list to foods with every word typed. When none has them all, as with a whole description, the closest ones are listed instead, by how many words they share. The words are looked for in a food's name and in what was typed to get it. Nothing goes to Claude until Add is tapped.

A food logged before is never sent to Claude again, by its name or by the same description, even with an amount in front, like "2 eggs" or "200 g rice": it opens at that amount. Only something new is estimated.

A food made of several things is still one line in the log, with a list of what's in it. Tap one to change how much there is or take it out, or add one that's missing, and the numbers follow. What it's measured in is only on the line that's open: cups, spoons, ounces, grams, or its own word, like eggs. Changing that doesn't change the food, and the app remembers it for next time. Adding the same food another day opens the same list, and what's changed there is only for that day. Edit this food changes it for good. All of that is free. Only an ingredient that's never been in the log is estimated, for a fraction of a cent. Foods saved before the app kept a list don't have one until they're estimated again. The code is in `public/mix.js`.

The camera reads a barcode by itself. A photo of food waits until you tap Estimate, so it can be taken again first, or have a description added: what a photo can't show, like the oil it was cooked in. Without one, only the photo is sent. Under the answer, Retake photo keeps the description and Edit description keeps the photo, and Claude is told its last answer so only what you changed moves. Food that was typed in can be reworded the same way. A nutrition label for a barcode that isn't in the lists is read as soon as it's photographed. The code is in `public/camera.js`.

A food logged before has a camera button next to Add. It asks Claude only how much of each thing is in the photo, because what's in it is already known. What Claude can't see keeps its usual amount, in gray, and what plainly isn't there is taken out. It's the same food afterward, with today's amounts, and the saved one stays as it was. A food with no list gets one this way, or only more or less of it if it's one thing, like eggs.

A photo can't show how big a bowl is, so one can be measured once: how far across it is, how many cups it holds, or both. Plates, mugs and lunch boxes count too, and one size is enough. It's picked above the shutter, and after any other photo of food, and Claude measures everything else by it. The bowl a food was in is picked by itself the next time. Up to 12 are kept. The code is in `public/dishes.js`.

## Lock Screen widgets

A web app can't put anything on an iPhone's Lock Screen, so Settings, Lock Screen widgets copies a short script for [Scriptable](https://apps.apple.com/us/app/scriptable/id1405459188), a free app that can. What's typed under Parameter picks one: nothing for two bars, `big` for one number, `all` for up to six, or any number's name, like `carbs`, for a ring. The line above the time works too. They show the same numbers and targets as Food.

The script holds a private link that can read today's food totals and nothing else: no food names, no other day, and no way to change anything. Turn off, on the same screen, ends it for good, and turning it on again makes a new one. iPhone decides when a widget updates, so one can run behind. With no signal it keeps today's last numbers, and once a new day starts it shows "--" until it hears from the server.

## Cardio

Other on the first page logs a machine, a run, a climb or anything else that isn't lifting: minutes, and a distance where there is one (miles, meters, yards or floors). Someone who does a lot of it can add Cardio to their days under Settings, Your days. It works like the lifting days, counting days since the last one. Trends adds up the minutes in each week, as far back as you choose. The code is in `public/cardio.js`. Friends you swap trends with don't see it.

## Keeping it safe

The log is kept on the phone and on the server. Settings, Save a copy puts everything in one file, and Bring one back reads it: it fills in what's missing and leaves what's already there alone. The first-time setup can start from that file too. It holds the log, not the passcode, the Claude key or any links.

Two phones can log at the same time, even with no signal. Food, activities, saved foods, your own exercises, your own days and the exercises that go by 2.5 lb are put together line by line (`keys` in `push()` in `src/index.js`). A single number, like body weight, takes whichever phone was sent last.

## Minimizing a lift

The arrow at the top of a lift puts it down without finishing it, and so does dragging the top of it down. It turns into a bar above the tabs with the exercise, the set you're on and the rest that's left, and everything else works as usual. The colour runs out as you rest, and then it says Go. Tap the bar or drag it up and the lift is just as it was. The bar covers Push, Pull, Other and Can't lift until you finish.

There's one lift at a time, so tapping a day takes you back to the one that's going. A workout from another day can still be changed or filled in, and the lift is there again afterwards. One left for twelve hours is finished by itself, and if iPhone closes the app the lift is on the screen when you open it again. The code is in `public/work.js`.

## A note on an exercise

Add a note, under the sets in a workout, keeps one line with that exercise, like "seat on 4". It shows under the name every time, and a tap changes it. Clearing it takes it off. Friends you swap trends with don't see it.

## Weights that go by 2.5

The weight goes by 5 lb. Tapping 2.5, between −5 and +5, makes the buttons and scrolling go by 2.5 for that exercise, today and every time after, until it's tapped again. Any other weight can be typed by tapping the number.

## Your own exercises

Type a name in the exercise list to add one, counted by weight, body weight or time. Edit changes its name everywhere, or takes it off the list. Workouts that have it keep it.

## Your own days

Other, Edit days (or Settings, Your days) picks the days on the first page. Make your own day adds one: a name and its exercises, in order. The first two muscles in the list are its colors, and what its days rested are counted by. It works like the days that come with the app, and can be mixed with them or replace them all. Between two of your own that are as rested as each other, like Upper A and Upper B, the one done longest ago is on top.

A day opens with what was done on it last time, unless it's been edited since. Edit renames it, and the workouts done on it go by the new name too. Deleting one leaves its workouts alone. The code is in `public/days.js`. Friends don't see any of it.

## About you

Three questions the first time the app opens: what you're after, how many days you can lift and what your day is like. "All of it" is for anyone who wants every goal at once: body weight stays put while muscle goes on and fat comes off. Each can be skipped, and all of them are under Settings, About you. They set the weight goal, a protein goal from your body weight, and the days on the first page. Days, a protein goal or workouts that are already yours are left alone.

Food then shows one gray line for today: about how much food is left. Calories are a rough estimate from body weight until three weeks of food and weigh-ins show the real number. There are no streaks or reminders, nothing is said about a day that's over or about eating past a number, and no number under 1,500 calories is ever shown. It only mentions calories or protein if that's something they follow. The code is in `public/you.js`. Friends don't see the answers.

## Weight goal

Trends asks once whether you want to gain, stay the same or lose, and words its advice to match. It's under Settings, Weight goal. Until it's answered, Trends gives the numbers and no opinion.

## Friends

At the bottom of Trends, Friends makes a link for someone else. They get their own passcode and their own log at `/f/<ten random letters>/`, kept in a separate database. They can use your Claude key only if you turn that on, up to 40 requests a day, and always with Haiku 5.5, the cheapest model, whichever one you use yourself. With a key of their own they pick the model. What each of them has cost you this month is under Settings, Claude. A friend with their own key isn't counted there.

Removing a friend locks them out at once. Their log is kept for 30 days in case it was a mistake: Bring back, at the bottom of Friends, returns it with the same link and passcode. After that it's deleted for good.

Two friends can swap trends once both have said yes, and either can stop it at any time. Only the numbers behind the Trends page are sent: exercises with their sets, weight, hours asleep and sleep stages, and each day's food totals. Food names, workout names, notes and times of day are left out.

## Claude credit

Claude has no way for an app to ask how much credit is left. Under Settings, Claude, you type in the amount from the Billing page once, and the server takes off what each request costs. It's an estimate: anything else that uses the same Claude account isn't seen, so type it in again after adding credit. If Claude says there's none left, it shows $0.00.

## Settings you can add in Cloudflare

These are optional, under Settings, Variables and Secrets.

- `PASSCODE`: six digits that replace the passcode, for when it's forgotten.
- `ANTHROPIC_API_KEY`: a Claude key to use instead of the one entered in the app.
